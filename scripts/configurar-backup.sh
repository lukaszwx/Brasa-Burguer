#!/usr/bin/env bash
# Backup gerenciado pode gerar custos. Nunca inicia mudanças sem --aplicar.
set -euo pipefail
if [[ $# -lt 1 || $# -gt 2 || ! "$1" =~ ^[a-z][a-z0-9-]{4,29}$ || ( $# -eq 2 && "$2" != '--aplicar' ) ]]; then
  echo 'Uso: bash scripts/configurar-backup.sh ID_DO_PROJETO [--aplicar]' >&2; exit 2
fi
projeto="$1"
args=(--project="$projeto" --database='(default)')
if [[ "${2:-}" != '--aplicar' ]]; then
  printf 'Modo de revisão. Nenhuma alteração feita.\nBackup diário, retenção de 7 dias, projeto %s. Confirme custos e permissões antes de usar --aplicar.\n' "$projeto"
  exit 0
fi
command -v gcloud >/dev/null || { echo 'Instale e autentique o Google Cloud CLI.' >&2; exit 1; }
# Se a listagem falhar, não tenta criar o agendamento.
existentes="$(gcloud firestore backups schedules list "${args[@]}" --format='value(name)')"
if [[ -n "$existentes" ]]; then
  echo 'O banco já possui agendamento(s). Revise-os no console; nada foi alterado.'
  exit 0
fi
gcloud firestore backups schedules create "${args[@]}" --recurrence=daily --retention=7d
