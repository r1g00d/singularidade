// Projetos: cada projeto é um buraco negro; as pastas (cérebros) dele giram em volta. Só agrupamento: nenhum
// arquivo é movido. Pasta sem projeto cai em "Sem projeto" (buraco próprio) até o usuário escolher.

import { SOLTAS } from './grafo.js';
import { t } from './i18n.js';

export const SEM_PROJETO = 'sem-projeto';
export const NOME_SEM_PROJETO = t('Sem projeto');

const igual = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const registroVazio = () => ({ projetos: [], pastas: {} });

// Primeira vez com pastas já adicionadas: cada pasta vira um projeto com o mesmo nome (o mapa fica como já era).
export function migrar(nomes) {
  const reg = registroVazio();
  for (const nome of nomes) {
    if (nome === SOLTAS) continue;
    const id = crypto.randomUUID();
    reg.projetos.push({ id, nome });
    reg.pastas[nome] = id;
  }
  return reg;
}

// Nome de projeto novo que não repete outro (sem diferenciar maiúsculas): Nome, Nome 2, Nome 3...
function nomeDeProjetoUnico(base, reg) {
  const limpo = base.replace(/\s+/g, ' ').trim().slice(0, 60) || 'Projeto';
  const usado = (n) => n === NOME_SEM_PROJETO || reg.projetos.some((p) => igual(p.nome, n));
  if (!usado(limpo)) return limpo;
  let n = 2;
  while (usado(`${limpo} ${n}`)) n++;
  return `${limpo} ${n}`;
}

// Cria o projeto no registro e devolve o id.
export function criarProjeto(reg, nome) {
  const id = crypto.randomUUID();
  reg.projetos.push({ id, nome: nomeDeProjetoUnico(nome, reg) });
  return id;
}

// Projeto da pasta: o do registro, ou SEM_PROJETO se não há entrada ou o projeto não existe mais.
export function projetoDe(reg, pasta) {
  const id = reg.pastas[pasta];
  return id && reg.projetos.some((p) => p.id === id) ? id : SEM_PROJETO;
}

// pastas: [{ nome, ... }] que existem agora. Devolve [{ id, nome, pastas }]: projetos do registro que têm pasta,
// na ordem de criação, e "Sem projeto" por último (só se tiver pasta). Projeto sem pasta some.
export function agrupar(reg, pastas) {
  const porProjeto = new Map(reg.projetos.map((p) => [p.id, []]));
  porProjeto.set(SEM_PROJETO, []);
  for (const p of pastas) porProjeto.get(projetoDe(reg, p.nome)).push(p);
  const lista = reg.projetos.map((p) => ({ id: p.id, nome: p.nome, pastas: porProjeto.get(p.id) }));
  lista.push({ id: SEM_PROJETO, nome: NOME_SEM_PROJETO, pastas: porProjeto.get(SEM_PROJETO) });
  return lista.filter((p) => p.pastas.length);
}

// Pastas reais (não "Novas notas") que ainda esperam um projeto.
export const pendentes = (reg, pastas) =>
  pastas.filter((p) => p.nome !== SOLTAS && projetoDe(reg, p.nome) === SEM_PROJETO).map((p) => p.nome);
