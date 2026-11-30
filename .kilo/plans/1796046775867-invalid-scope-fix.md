# Plano: Corrigir escopo OAuth inválido no Apps Script

## Problema

Login com Google falha com erro `400: invalid_scope`:

```
Some requested scopes were invalid.
valid=[spreadsheets, script.external_request]
invalid=[script.properties]
```

O escopo `https://www.googleapis.com/auth/script.properties` **não existe** no Google OAuth. Não há esse escopo para o Properties Service do Apps Script.

## Causa

`apps-script/appsscript.json:13` lista `script.properties` em `oauthScopes`. O Google rejeita esse escopo durante o consent screen OAuth.

## Correção

1. Remover a linha `"https://www.googleapis.com/auth/script.properties"` do `appsscript.json` (mantendo `script.external_request`, que é válido).
2. Re-deploy do Apps Script Web App para atualizar o manifesto e o consent screen do Google Cloud Console.
3. Tentar login novamente para validar que o erro `invalid_scope` não ocorre mais.

## Arquivos afetados

- `apps-script/appsscript.json` — remover a linha 13 (`script.properties`).

## Validação

- Após o re-deploy, fazer login com `maiquelbsb@gmail.com` no NextAuth.
- Confirmar que não há mais erro `invalid_scope` e que o token de acesso é obtido com sucesso.

## Notas

- Nenhum outro arquivo referência `script.properties` (confirmado via grep). Os escopos solicitados durante o login do usuário estão em `src/lib/auth/auth.ts` e `src/lib/googleAuth.ts`, que não incluem `script.properties`.
- O Properties Service no Apps Script funciona sem esse escopo porque o script roda como `USER_DEPLOYING` (executeAs).
