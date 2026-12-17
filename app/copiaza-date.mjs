// Datele demo au o singură sursă: folderul demo/ din rădăcina repo-ului.
import { cpSync } from 'node:fs'
cpSync(new URL('../demo', import.meta.url), new URL('./public/date', import.meta.url), { recursive: true })
