create schema if not exists devtrack;
revoke all on schema devtrack from public;
create table if not exists devtrack.accounts (
 id bigint primary key, login text not null, next_report timestamptz
);
create table if not exists devtrack.sessions (
 digest text primary key, account bigint references devtrack.accounts on delete cascade,
 token text not null, expires timestamptz not null
);
create index if not exists sessions_expiry on devtrack.sessions(expires);
create table if not exists devtrack.saved (
 account bigint references devtrack.accounts on delete cascade, login text not null, primary key(account, login)
);
revoke all on all tables in schema devtrack from public;
