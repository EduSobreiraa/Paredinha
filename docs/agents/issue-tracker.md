# GitHub Issues

Registre tarefas e especificações em `EduSobreiraa/Paredinha` com `gh`.
Antes da primeira criação da sessão, confira `gh repo view --json nameWithOwner`.
Se o destino for outro, confirme com o usuário antes de publicar.

- Publique com `gh issue create --title "..." --body-file -`.
- Consulte com `gh issue view <n> --json number,title,body,labels,comments`.
- Liste com `gh issue list --state open` e filtre por `--label` quando necessário.
- Vincule subtarefas com `gh issue edit <pai> --add-sub-issue <filha>`.
- Registre bloqueios com `gh issue edit <filha> --add-blocked-by <bloqueadora>`.
  A tarefa fica livre quando todas as bloqueadoras estiverem fechadas.
- Altere etiquetas com `gh issue edit <n> --add-label "..."` ou `--remove-label "..."`.
- Explique a decisão com `gh issue comment <n> --body "..."` antes de `gh issue close <n>`.

**PRs as a request surface: no.**

## Wayfinder

Use uma issue `wayfinder:map` com subtarefas `wayfinder:<tipo>`.
Na ordem do mapa, escolha a primeira aberta sem responsável nem bloqueios ativos.
Assuma com `gh issue edit <n> --add-assignee @me`.
Ao concluir, comente, feche e registre um resumo com link no mapa.
