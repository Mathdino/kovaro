# KOVARO — sistema (PMS privado)

Next.js 16 (App Router) + TypeScript + Tailwind 4 · PostgreSQL (Neon) + Prisma 7 · iCal agora, API (channel manager) depois.
O site institucional fica na pasta acima (`../`) e **não** faz parte deste app.

## Rodar localmente

```bash
npm install
npx prisma generate
npx prisma migrate deploy        # usa DIRECT_URL (conexão direta, sem pooler)
npm run db:seed                  # organização "KOVARO Demo" + 6 imóveis com calendários de demonstração
npm run dev                      # http://localhost:3210
npm run worker                   # (outro terminal) sincroniza a cada SYNC_INTERVAL_MINUTES (padrão 15)
npm test                         # unitários + aceitação (seção 12) contra o banco do .env
```

Login de teste: `SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD` do `.env` (só local). Em produção não há cadastro público:
o administrador técnico gera o convite do primeiro OWNER com

```bash
npm run invite -- --org "Nome do cliente" --email dono@exemplo.de --locale de
```

## Variáveis (`.env.example`)

`DATABASE_URL` (pooler) · `DIRECT_URL` (migrations) · `APP_BASE_URL` · `CRON_SHARED_SECRET` · `ICAL_ENCRYPTION_KEY` (32 bytes base64) ·
`BEDS24_REFRESH_TOKEN_ENCRYPTION_KEY` (fase API) · `LOG_LEVEL` · `SYNC_INTERVAL_MINUTES` · `ICAL_DEV_ALLOW_LOCAL` (**nunca** em produção).

## Estrutura

- `prisma/schema.prisma` — Organization, User, Membership, Invitation, Property, ChannelListing, Reservation, ReservationExternalRef, AvailabilityBlock, IntegrationConnection, SyncRun, SyncIssue, WebhookEvent, FinanceEntry, AuditLog (+ Session, PasswordReset, RateLimit, ReservationChange).
- `src/modules/integrations/ical/` — `reader.ts` (download com proteção SSRF, hosts por canal, redirect revalidado, timeout/tamanho), `parser.ts` (RFC 5545: dia inteiro, TZID, sem DTEND, RRULE/EXDATE/RECURRENCE-ID, UID repetido), `exporter.ts` + `feed.ts` (feed de saída por destino, sem PII, ETag/304).
- `src/modules/integrations/sync/` — `sync.ts` (job por anúncio: lock, SyncRun, upsert idempotente, status), `reconciliation.ts` (tombstone), `conflict.ts` (eco + conflitos).
- `src/modules/integrations/beds24/` — esqueleto da fase API. **Não implementado**: consultar a documentação oficial atual antes de programar.
- `src/app/api/` — rotas da seção 8 (`/api/calendars/[token]` é o feed público).

## Regras de sincronização (documentadas)

- Intervalo interno de 15 min é política do sistema, **não** garantia dos canais (Airbnb importa ~3 h). A UI nunca promete bloqueio instantâneo.
- Ausente do feed numa leitura com sucesso → "suspeito"; cancela (nunca apaga) após **3 leituras seguidas e 30 min**. Itens já encerrados não são tocados.
- Falha de rede, arquivo inválido ou feed vazio inesperado → snapshot anterior preservado + alerta (`SyncIssue`). 3 falhas seguidas = `ERROR`.
- Feed para o Airbnb = bloqueios manuais + itens do Booking; feed para o Booking = bloqueios manuais + itens do Airbnb. Ecos (bloqueio que só repete o que publicamos, criado depois) são suprimidos.
- Conflito = sobreposição de noites entre origens diferentes → alerta; nunca cancela reserva confirmada.
- Imóvel com `syncMode = BEDS24` não roda iCal (sem duas autoridades escrevendo).

## Cron em produção

Worker próprio (`npm run worker`) **ou** cron externo chamando `POST /api/internal/jobs/sync` com `Authorization: Bearer $CRON_SHARED_SECRET`.
(Vercel Cron em plano gratuito roda só 1×/dia — usar plano pago ou cron externo para 15 min.)

## Pendências conhecidas

- Envio de e-mail (recuperação de senha/convite): sem provedor configurado; em dev o link de redefinição sai no log, e o OWNER gera links em Equipe.
- Fase 7/8 (API) e notificações por e-mail.
- Testes E2E Playwright (aceitação hoje é Vitest + banco real).
