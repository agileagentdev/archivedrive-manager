# ArchiveDrive Manager — Safe Storage / protótipo 0.1.0

Núcleo local em JavaScript ESM, usando APIs Node compatíveis em princípio com Deno 2.2+ (`node:sqlite`). Não é o produto final, instalador, nem EXE. Nenhum componente foi instalado no computador do usuário. Não foram usados dados nem credenciais reais.

## Executar testes de desenvolvimento

Em ambiente de desenvolvimento com Node 22.16+:

```
node tests/run.mjs
```

O script cria cinco processos em paralelo, cada um com duas tarefas e um diretório temporário isolado. O teste ADM-022 usa SIGKILL em Linux. O resultado registrado em `test-results.txt` vem da execução local. Deno e Windows não estavam disponíveis no ambiente de teste; os testes não são homologação Windows.

## Organização

- `src/core.mjs`: Store, SQLite WAL/FULL, configurações, spool por conta, journal, gravação sincronizada, recuperação, capacidade, reconciliação e backup.
- `src/remote.mjs`: adaptador opcional para rclone, sem invocação real nos testes. Requer remotes já configurados. Não usar com dados reais antes de homologar. Código de saída 4 tratado como ausência de arquivo; outros erros não autorizam upload. `--immutable` não constitui garantia atômica contra escritores concorrentes.
- `tests/workers.mjs`: 10 testes de desenvolvimento.
- `tests/run.mjs`: execução paralela em 5 processos.

## Política do protótipo

Padrões selecionados: limite de 50 GiB, reserva de 25 GiB, retenção desejada de 7 dias. A retenção é só configuração, não há limpeza automática. O diretório deve ser passado ao Store e ficar fora da pasta do futuro executável (sugestão Windows E:\\ArchiveDriveData; validar existência e se é uma unidade física). A aplicação completa terá de localizar esse diretório de maneira persistente. As contas guardam apenas metadados não secretos; DPAPI e integração de credenciais ainda não implementadas.

A entrada é copiada para payload.partial, sincronizada e validada contra MD5/SHA-256 antes de ser promovida a payload e registrada no SQLite. O original permanece intacto. Manifestos permitem recuperar arquivos sem linha no banco. Arquivos parciais/corrompidos não são apagados. O adaptador remoto compara tamanho e MD5 informados pelo servidor, não SHA-256 remoto. A ausência de checksum mantém a tarefa pendente. Nenhum arquivo é automaticamente apagado, nem mesmo após confirmação. O limite de capacidade rejeita novas entradas, mas não elimina pendências.

## Limites importantes / próximos passos

- Apenas um controlador escritor por raiz de dados; bloqueio interprocessos, leases e agendamento persistente de retentativas ainda necessários. Os cinco workers são processos de teste isolados, não cinco agentes permanentes ou cinco escritores no mesmo banco.
- Teste de SIGKILL não equivale a corte de energia, teste de NTFS ou verificação de hardware. fsync de diretórios no Windows não implementado. Validar FlushFileBuffers e durabilidade das renomeações no Windows. Não há garantia para bytes ainda não persistidos.
- ADM-028 testa reabertura do núcleo, não atualização de executável. Migração de esquema e atualização/rollback reais pendentes.
- Backup SQLite por VACUUM INTO, verificado por integrity_check; restauração em diretório vazio não sobrescreve dados. Backup não contém payloads. Se spool estiver ausente, jobs serão bloqueados, nunca declarados recuperados. Backup integral e recuperação conjunta do spool ainda pendentes.
- Montagem WinFsp, interceptação de gravações/movimentos Explorer, integração completa de VFS, downloads, DPAPI, bandeja, dashboard e empacotamento Deno/rclone/WinFsp ainda pendentes. Não mover originais para uma unidade virtual não homologada.
- A reconciliacão é testada com adaptador simulado. Verificar o comportamento real da API assíncrona Archive.org, permissões e tratamento de conflitos. Archive.org é destinado à preservação/acesso público, não a backup privado.
