import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class MergeTaskDto {
  @ApiProperty({ description: 'Tarefa duplicada que será incorporada a esta e arquivada' })
  @IsUUID()
  sourceId!: string;
}
