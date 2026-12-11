# Laboratório de Tesla

Plugin Obsidian para acompanhar **cursos com aulas em vídeo**: cursos → módulos → aulas, com progresso, tempo assistido, nota 0–10, data, cronômetro, streak e flashcards.

## Instalação

- **BRAT:** adicione o repositório `oodeus369-byte/laboratorio-tesla`.
- **Manual:** copie `main.js` e `manifest.json` da release para
  `<vault>/.obsidian/plugins/laboratorio-tesla/` e recarregue o Obsidian.

Abra pelo ícone de laboratório na barra lateral ou pelo comando **Abrir Laboratório de Tesla**.

Navegação: **cartões de curso agrupados por `Categoria de Estudos`** → clique no curso (módulos e aulas) → clique na aula (materiais).

As categorias vêm de `Categoria de Estudos:` nas notas de curso **e de aula** — vale a nota modificada mais recentemente, então mudar a propriedade direto na nota e sincronizar funciona. `matéria do concurso:` só é usado como fallback.

Botão **🎨 Tema** no painel: 12 temas, com preferência por escuros. Escuros: Bobina de Tesla (padrão), Painel de Instrumentos, Âmbar Noturno, Minimal Lab, Osciloscópio, Cobre e Ardósia, Violeta Profunda, Caderno de Campo, Tesla AC/DC e Grafite Azul. Claros (no fim da lista): Caderno de Laboratório e Laboratório Ártico. A escolha fica salva no `data.json` e vale também para os formulários.

**Flashcards:** cada aula tem uma seção com frente, verso, tipo, tags, nível e próxima revisão. Use ✓ Acertei / ✗ Errei para evoluir o card, ✎ para editar e ✕ para excluí-lo. O formulário tem editores ricos como no Track: B, I, U, S, listas, **Normal** (seletor de estilo Normal/Título/Citação/Código), √π (paleta matemática), TX, LINK e IMAGEM. TIPO inclui Flip. O botão IMAGEM abre um menu com **Interna** (imagens do cofre) e **Externa** (URL ou arquivo do dispositivo); você também pode colar uma imagem com Ctrl+V em FRENTE ou VERSO. Arquivos locais são salvos em `Mídias/Imagens`. A capa usa o mesmo menu num único botão “Escolher imagem”.

Materiais da aula: um único campo **Título** serve para vídeo, PDF ou nota (o nome da aula vem preenchido por padrão) e aparece no botão; o botão ✎ edita título e link. O botão **✎** edita título e link. O plugin grava os PDFs em `pdfs:` como wikilinks (`[[PDFs/arquivo.pdf]]`); URLs externas ficam como URL. O **✕** do PDF/vídeo remove o link da nota (`pdfs:` / `Link da Aula:`) e do plugin — o arquivo do cofre continua lá; o **✕** da nota só esconde o atalho na interface. Para trazer um PDF de volta, adicione o mesmo link novamente sem duplicar.

Links de PDF no formato `[[arquivo.pdf#search=texto|alias]]` abrem com o sublink, usando o PDF++ do Obsidian.

A **capa** de cada curso vem de `banner:` na nota de curso — pode ser `[[imagem.jpg]]` do cofre ou uma URL externa. No card do curso, o botão **🖼 Capa** permite trocar a imagem; “Buscar imagem no vault” mostra uma **miniatura** de cada imagem ao lado do caminho. Se o curso ainda não tiver nota, o plugin cria uma a partir do template `Novo Curso.md`, grava o `banner:` com wikilink e vincula a nota ao curso. Caminhos simples são convertidos para `[[caminho/imagem.jpg]]`.

## Botões

- **＋ Novo curso**, **＋ Módulo**, **＋ Aula**, **＋ Material / link** e **＋ Flashcard** abrem formulários nativos do Obsidian. Não usam `prompt()`.
- **🗑 Excluir** (ao lado de **🖼 Capa**) remove o curso do plugin, seus módulos/aulas e a nota do cofre, após confirmação. A exclusão é permanente: o nome entra numa lista de cursos ignorados e o curso não volta no sync, mesmo que alguma nota ainda o cite. O curso também sai de **Escolher cursos**.
- Trocar `Módulo:` numa nota de aula move a aula para o novo módulo no sync — sem duplicata; módulos automáticos vazios e aulas sem nota são removidos.
- **＋ Módulo** lista os valores já usados na propriedade `Módulo` do cofre (não só os módulos do curso atual) e também permite criar um novo.
- **＋ Novo curso** oferece uma lista com os valores já usados em `Categoria de Estudos` (com campo para categoria nova) e cria a nota de curso no cofre na hora.
- **👁 Escolher cursos:** marque quais cursos aparecem no painel; os ocultos continuam salvos, só não aparecem.
- **Sincronizar notas:** relê o cofre e atualiza cursos/módulos/aulas.
- **Mão dupla:** ao criar uma aula no plugin, uma nota é gerada no cofre a partir do template `Módulo - 0.md` (nunca sobrescreve nota existente). Marcar vista ou adicionar material no plugin atualiza `Feito:`, `Link da Aula:` e `pdfs:` nessa nota. A pasta das notas pode ser alterada em **Escolher cursos**.

## Como funciona

- **Sincronizar notas** lê as notas do cofre (`Cursos:`, `Módulo:`, `Link da Aula:`, `Feito:`, `pdfs:`) e monta cursos, módulos e aulas automaticamente. Pastas padrão: `Brain/Estudos/Tarefas - Cursos/Note Tarefas - Cursos` e `Concursos`.
- **Feito:** marque `Feito: true` na nota; o plugin espelha como “vista” no painel. O plugin **não escreve na nota** — ela continua sendo só o caderno.
- **▶️** abre o link do vídeo no navegador (sem player embutido).
- **⏱** inicia/para o cronômetro e acumula o tempo assistido na aula.
- **Nota 0–10** e data ficam no plugin; a porcentagem de progresso aparece só no painel.
- Aulas criadas manualmente (sem nota) são marcadas no próprio painel.

## Privacidade

O `data.json` com o progresso fica apenas na pasta do plugin no seu vault. **Nunca** é publicado no GitHub nem apagado pelo deploy. O plugin escreve em notas Markdown **apenas** para criar a nota de uma aula nova ou atualizar os campos da nota vinculada a ela; o texto do caderno e as demais propriedades do template são preservados.

**Templates:** o plugin prefere os arquivos `Templates/Cursos-Templates/Cursos/Novo Curso.md` e `Templates/Cursos-Templates/Tarefas Cursos/Módulo - 0.md` do cofre. Se não existirem, usa cópias completas embutidas no `main.js` — o plugin funciona em qualquer vault sem precisar copiar templates à mão.

## Versão

v1.0.0 — primeiro release.
