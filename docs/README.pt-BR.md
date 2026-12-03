# ArchiveDrive Manager — Safe Storage

**v0.3.0-alpha: código de desenvolvimento, não instalador homologado.** O objetivo é criar unidades virtuais Windows configuráveis para itens do Internet Archive, com executável único, cache persistente e proteção contra perdas. O Internet Archive não é armazenamento privado.

## Como testar

Para desenvolvedores, instale Node.js 22.16 ou superior. Na pasta do projeto:

```powershell
node tests/run.mjs
node tests/run-round2.mjs
node src/main.mjs serve 'E:\ArchiveDriveData'
```

Use a URL local com token exibida no terminal. Para recuperar, encerre todos os processos e execute `node src/main.mjs recover 'E:\ArchiveDriveData'`. Para copiar o cache e o banco para outro diretório vazio (pai existente), execute `node src/main.mjs snapshot 'E:\ArchiveDriveData' 'F:\ArchiveDriveSnapshot'`. A origem não é apagada. Não use durante gravações. Se um lock sobrar após falha, confirme que todos os processos encerraram antes de remover apenas `controller.lock`.

## Instalação final prevista

Um único `ArchiveDriveManager.exe`, sem instalação manual de dependências. A ativação do WinFsp exige permissões administrativas se ausente. O script `scripts/build.ps1` é somente para desenvolvedores; necessita Deno e binários oficiais previamente verificados. Ainda não foi compilado e não há EXE neste pacote. O módulo de montagem atual é experimental, somente leitura, um item por unidade; montagem automática das contas, DPAPI integrado, gravação Explorer, driver e bandeja estão pendentes. Consulte o README principal para comandos de montagem experimental e limitações.

## Segurança e testes

O núcleo protege pendências e mantém arquivos originais. Nenhuma limpeza automática. Os cinco processos locais de testes executaram duas tarefas cada; três aprovadas no escopo local e sete parciais. Windows, desligamento físico, conexão real com Archive.org e segundo disco ainda não foram homologados. Veja os relatórios e ROADMAP.md. Não use para cópia única dos arquivos.

## Terceira rodada

Execute `node tests/run-round3.mjs`. Cinco processos: dois testes aprovados no escopo local, seis tarefas parciais, duas bloqueadas. O comando `inspect-lock` apenas diagnostica bloqueios; não remove arquivos automaticamente. O dashboard apresenta totais por estado, não telemetria de cada byte. A montagem múltipla ainda é um plano somente leitura. O protótipo de bandeja e DPAPI não foram homologados no Windows. A compilação do EXE continua pendente.
