import { Icon } from '../../components/Icon';
import { TASK_STATUS_LABELS, type Task } from '../../types/tasks';

interface MergeTasksModalProps {
  /** Tarefa arrastada (a repetida): é incorporada à outra e arquivada. */
  source: Task;
  /** Tarefa sobre a qual o post-it foi solto: é a que continua. */
  target: Task;
  merging: boolean;
  onMerge: () => void;
  onDecline: () => void;
}

/**
 * Post-it solto sobre outro: pergunta se as tarefas são repetidas e devem virar uma só.
 * "Não" muda o status da tarefa arrastada se ela veio de outra coluna; na mesma coluna, nada muda.
 */
export function MergeTasksModal({
  source,
  target,
  merging,
  onMerge,
  onDecline,
}: MergeTasksModalProps) {
  const otherColumn = source.status !== target.status;
  const label = (task: Task) => (task.code ? `${task.code} · ${task.title}` : task.title);
  return (
    <div className="mobile-modal-overlay fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="merge-tasks-title"
        className="mobile-modal-panel w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-brand-purple">
          <Icon name="file" className="h-5 w-5" />
        </div>
        <h2 id="merge-tasks-title" className="mt-4 font-heading text-xl font-bold text-slate-900">
          Mesclar as tarefas?
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Se as tarefas são repetidas, elas viram uma só:
        </p>
        <div className="mt-3 space-y-2 text-sm">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Continua ({TASK_STATUS_LABELS[target.status]})
            </p>
            <p className="mt-0.5 font-semibold text-slate-800">{label(target)}</p>
          </div>
          <div className="rounded-xl border border-dashed border-slate-300 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Incorporada e arquivada ({TASK_STATUS_LABELS[source.status]})
            </p>
            <p className="mt-0.5 font-semibold text-slate-800">{label(source)}</p>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">
          A tarefa que continua recebe a descrição da repetida, os responsáveis das duas, a maior
          prioridade, o prazo mais próximo e os anexos.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" disabled={merging} onClick={onDecline}>
            {otherColumn
              ? `Não, apenas mover para ${TASK_STATUS_LABELS[target.status]}`
              : 'Não mesclar'}
          </button>
          <button
            type="button"
            className="btn-primary"
            autoFocus
            disabled={merging}
            onClick={onMerge}
          >
            {merging ? 'Mesclando…' : 'Sim, mesclar'}
          </button>
        </div>
      </div>
    </div>
  );
}
