/** Grava as lojas de exemplo (src/lib/mock/dados.ts). Não faz nada em lojas que já existem. */
import { loadEnvConfig } from "@next/env";
import { lojas, produtos } from "../../lib/mock/dados";
import { conectar } from "./conexao";
import * as t from "./schema";
import { criarLojistasDeTeste } from "./seed-lojistas";

async function main() {
  loadEnvConfig(process.cwd());
  const { db, cliente } = conectar();
  try {
    for (const { horarios, taxasPorBairro, pausadaAte, ...dados } of lojas) {
      await db.transaction(async (tx) => {
        const [loja] = await tx.insert(t.loja)
          .values({ ...dados, pausadaAte: pausadaAte ? new Date(pausadaAte) : null, situacaoCadastro: "aprovada" })
          .onConflictDoNothing({ target: t.loja.slug })
          .returning({ id: t.loja.id });
        if (!loja) return;

        const turnos = horarios.flatMap((turno, dia) => (turno ? [{ lojaId: loja.id, dia, ...turno }] : []));
        if (turnos.length) await tx.insert(t.turno).values(turnos);
        await tx.insert(t.taxaBairro).values(taxasPorBairro.map((x, ordem) => ({ lojaId: loja.id, ordem, ...x })));

        const daLoja = produtos.filter((p) => p.lojaSlug === dados.slug);
        const secoes = new Map<string, string>();
        for (const nome of new Set(daLoja.map((p) => p.secao))) {
          const [s] = await tx.insert(t.secao).values({ lojaId: loja.id, nome, ordem: secoes.size }).returning({ id: t.secao.id });
          secoes.set(nome, s.id);
        }

        for (const [ordem, { id, secao, grupos, lojaSlug, ...p }] of daLoja.entries()) {
          void lojaSlug;
          await tx.insert(t.produto).values({ ...p, id, lojaId: loja.id, secaoId: secoes.get(secao)!, ordem });
          // no mock os grupos se repetem entre produtos: os ids são prefixados para ficarem únicos
          for (const [ordemGrupo, { opcoes, ...g }] of (grupos ?? []).entries()) {
            const grupoId = `${id}-${g.id}`;
            await tx.insert(t.grupoOpcoes).values({ ...g, id: grupoId, produtoId: id, ordem: ordemGrupo });
            await tx.insert(t.opcao).values(opcoes.map((o, i) => ({ ...o, id: `${grupoId}-${o.id}`, grupoId, ordem: i })));
          }
        }
      });
    }
    await criarLojistasDeTeste(db);
    console.log("Seed concluído.");
  } finally {
    await cliente.end();
  }
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
