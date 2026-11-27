const { test, before } = require('node:test');
const assert = require('node:assert/strict');

// Mesclar tarefas repetidas no Kanban (POST /tasks/:id/merge): a de destino continua com os dados
// das duas e a arrastada é arquivada. PMO, Google e auditoria simulados.

let TasksService;
before(() => {
  ({ TasksService } = require('../dist/src/tasks/tasks.service'));
});

const admin = {
  sub: 'u-admin',
  email: 'admin@x.com',
  name: 'Admin',
  roleName: 'Administrador',
  permissions: ['tasks.edit', 'tasks.delete'],
};

function task(overrides) {
  return {
    id: 't',
    code: 'TAR1',
    title: 'Tarefa',
    description: null,
    status: 'TODO',
    priority: 'MEDIUM',
    dueDate: new Date('2026-11-30T15:00:00Z'),
    leadId: null,
    lead: null,
    assignees: [{ user: { id: 'u1', name: 'Tiago', email: 'tiago@x.com' } }],
    createdByUserId: 'u1',
    deletedAt: null,
    ...overrides,
  };
}

function setup(tasks) {
  const calls = { update: [], archive: [], copy: [], removeAll: [], audit: [] };
  const pmo = {
    get: async (id) => tasks[id],
    copyAttachments: async (from, to) => (calls.copy.push([from, to]), 2),
    update: async (id, input) => (calls.update.push([id, input]), { ...tasks[id], ...input }),
    archive: async (id) => calls.archive.push(id),
  };
  const service = new TasksService(
    { lead: { findMany: async () => [] } },
    { record: async (entry) => calls.audit.push(entry) },
    {},
    { removeAll: async (id) => calls.removeAll.push(id), refresh: async () => undefined },
    pmo,
    { requestForTask: async () => undefined },
  );
  service.hiddenLeadIds = async () => undefined;
  return { service, calls };
}

test('mescla a arrastada na de destino e arquiva a arrastada', async () => {
  const target = task({ id: 'a', code: 'TAR1', title: 'Monitorar custos', description: 'Original' });
  const source = task({
    id: 'b',
    code: 'TAR2',
    title: 'Controlar gastos',
    description: 'Desligar a máquina',
    status: 'IN_PROGRESS',
    priority: 'HIGH',
    dueDate: new Date('2026-11-28T15:00:00Z'),
    leadId: 'lead-1',
    assignees: [
      { user: { id: 'u1', name: 'Tiago', email: 'TIAGO@x.com' } },
      { user: { id: 'pmo:franco@x.com', name: 'Franco', email: 'franco@x.com' } },
    ],
  });
  const { service, calls } = setup({ a: target, b: source });
  await service.merge('a', { sourceId: 'b' }, admin);

  assert.deepEqual(calls.copy, [['b', 'a']]);
  const [id, input] = calls.update[0];
  assert.equal(id, 'a');
  assert.match(input.description, /^Original\n\n--- Mesclada da tarefa "TAR2 · Controlar gastos"/);
  assert.match(input.description, /Desligar a máquina$/);
  assert.equal(input.priority, 'HIGH');
  assert.equal(input.dueDate, '2026-11-28T15:00:00.000Z');
  assert.equal(input.leadId, 'lead-1');
  assert.deepEqual(
    input.assigneePeople.map((p) => p.email),
    ['tiago@x.com', 'franco@x.com'],
  );
  assert.equal(input.status, undefined, 'o status da tarefa de destino não muda');
  assert.deepEqual(calls.archive, ['b']);
  assert.deepEqual(calls.removeAll, ['b']);
  assert.equal(calls.audit[0].action, 'TASK_MERGED');
});

test('não piora a de destino: prioridade menor, prazo maior e mesmos responsáveis ficam de fora', async () => {
  const target = task({ id: 'a', priority: 'URGENT', leadId: 'lead-a' });
  const source = task({
    id: 'b',
    priority: 'LOW',
    dueDate: new Date('2026-12-15T15:00:00Z'),
    leadId: 'lead-b',
  });
  const { service, calls } = setup({ a: target, b: source });
  await service.merge('a', { sourceId: 'b' }, admin);
  const [, input] = calls.update[0];
  assert.equal(input.priority, undefined);
  assert.equal(input.dueDate, undefined);
  assert.equal(input.leadId, undefined);
  assert.equal(input.assigneePeople, undefined);
});

test('recusa tarefa concluída, a mesma tarefa e quem não pode arquivar a arrastada', async () => {
  const { service, calls } = setup({
    a: task({ id: 'a' }),
    b: task({ id: 'b', createdByUserId: 'outro' }),
    c: task({ id: 'c', status: 'DONE' }),
  });
  await assert.rejects(service.merge('a', { sourceId: 'a' }, admin), /diferentes/);
  await assert.rejects(service.merge('a', { sourceId: 'c' }, admin), /concluídas/);
  await assert.rejects(service.merge('c', { sourceId: 'a' }, admin), /concluídas/);
  const own = { ...admin, roleName: 'Comercial', permissions: ['tasks.edit', 'tasks.delete.own'] };
  await assert.rejects(service.merge('a', { sourceId: 'b' }, own));
  assert.equal(calls.archive.length, 0);
});
