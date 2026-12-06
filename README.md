# Laboratório de Tesla

Plugin Obsidian para acompanhar **cursos com aulas em vídeo**: cursos → módulos → aulas, com progresso, tempo assistido, nota 0–10, data, cronômetro, streak e flashcards.

## Instalação

- **BRAT:** adicione o repositório `oodeus369-byte/laboratorio-tesla`.
- **Manual:** copie `main.js` e `manifest.json` da release para
  `<vault>/.obsidian/plugins/laboratorio-tesla/` e recarregue o Obsidian.

Abra pelo ícone de laboratório na barra lateral ou pelo comando **Abrir Laboratório de Tesla**.

Navegação: **cartões de curso por categoria** → clique no curso (módulos e aulas) → clique na aula (materiais).

## Botões

- **＋ Novo curso**, **＋ Módulo**, **＋ Aula**, **＋ Material / link** e **＋ Flashcard** abrem formulários nativos do Obsidian. Não usam `prompt()`.
- **👁 Escolher cursos:** marque quais cursos aparecem no painel; os ocultos continuam salvos, só não aparecem.
- **Sincronizar notas:** relê o cofre e atualiza cursos/módulos/aulas sem escrever nas notas.

## Como funciona

- **Sincronizar notas** lê as notas do cofre (`Cursos:`, `Módulo:`, `Link da Aula:`, `Feito:`, `pdfs:`) e monta cursos, módulos e aulas automaticamente. Pastas padrão: `Brain/Estudos/Tarefas - Cursos/Note Tarefas - Cursos` e `Concursos`.
- **Feito:** marque `Feito: true` na nota; o plugin espelha como “vista” no painel. O plugin **não escreve na nota** — ela continua sendo só o caderno.
- **▶️** abre o link do vídeo no navegador (sem player embutido).
- **⏱** inicia/para o cronômetro e acumula o tempo assistido na aula.
- **Nota 0–10** e data ficam no plugin; a porcentagem de progresso aparece só no painel.
- Aulas criadas manualmente (sem nota) são marcadas no próprio painel.

## Privacidade

O `data.json` com o progresso fica apenas na pasta do plugin no seu vault. **Nunca** é publicado no GitHub nem apagado pelo deploy. Nada é escrito nas notas Markdown.

## Versão

v1.0.0 — primeiro release.
