/** Só um atalho: sem cookie, vai para o login. Quem protege os dados são as actions e rotas. */
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_SESSAO } from "./server/auth/cookie";

export function proxy(request: NextRequest) {
  if (request.cookies.has(COOKIE_SESSAO)) return NextResponse.next();
  return NextResponse.redirect(new URL("/painel/entrar", request.url));
}

export const config = { matcher: ["/painel", "/painel/((?!entrar$).*)"] };
