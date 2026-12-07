"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { requisicaoApi } from "@/lib/api";

function ConteudoVerificacao(){
    const router = useRouter();
    const parametros = useSearchParams();
    const [email, setEmail] = useState(parametros.get("email") || "");
    const [codigo, setCodigo] = useState("")
    const [mensagem, setMensagem] = useState("");
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function confirmarCodigo(evento) {
        evento.preventDefault();
        setErro("");
        setMensagem("");
        setCarregando(true);

        try{
            const dados = await requisicaoApi("/auth/verificar", {
                metodo: "POST",
                corpo: { email, codigo: codigo.trim() },
            });
            setMensagem(dados.mensagem || "Conta verificada com sucesso.");
            setTimeout(() => router.push("/login"), 1200);
        }catch (e){
            setErro(e.message);
        }finally {
            setCarregando(false);
        }
    }

    async function solicitarNovoCodigo(){
        if(!email){
            setErro("informe seu e-mail para reenviar o código.");
            return;
        }
        setErro("");
        setMensagem("");
        setCarregando(true);

        try{
            const dados = await requisicaoApi("/auth/reenviar-codigo", {
                metodo: "POST",
                corpo: {email},
            });
            setMensagem(dados.mensagem || "Novo código gerado no servidor.");
        }catch (e){
            setErro(e.message);
        }finally{
            setCarregando(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4
        text-slate-100">
            <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-8
            shadow-xl">
                <h1 className="text-2xl font-bold text-white">Verificaçao de Conta</h1>
                <p className="mt-1 text-sm text-slate-400">
                    informe seu e-mail e o código de 6 dígitos gerado pelo servidor.
                </p>

                <form onSubmit={confirmarCodigo} className="mt-6 space-y-4">
                    <div>
                        <label className="mb-1 block text-sm text-slate-300">E-mail</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="voce@empresa.com"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2
                            text-sm text-white outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label className="mb-1 block text-sm text-slate-300">Código (6 dígitos)</label>
                        <input
                            type="text"
                            required
                            maxLength={6}
                            value={codigo}
                            onChange={(e) => setCodigo(e.target.value)}
                            placeholder="000000"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2
                            text-center text-lg tracking-[0.35em] text-white outline-none
                            focus:border-blue-500"
                        />
                    </div>

                    {erro && (
                        <div className="rounded-lg border-red-800 bg-red-950/60 px-3 py-2 text-sm
                        text-red-300">
                            {erro}
                        </div>
                    )}

                    {mensagem && (
                        <div className="rounded-lg border border-emerald-800 bg-emerald-950/60 px-3 py-2
                        text-sm text-emerald-300">
                            {mensagem}
                        </div>
                    )}

                    <button
                    type="submit"
                    disabled={carregando}
                    className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white
                    transition hover:bg-blue-500 disabled:opacity-50"
                    >
                        {carregando ? "Validando...": "Confirmar código"}
                    </button>
                </form>

                <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
                    <button
                    type="button"
                    onClick={solicitarNovoCodigo}
                    className="text-blue-400 hover:underline"
                    >
                        Reenviar código
                    </button>
                    <Link href="/login" className="hover:text-white">
                        Voltar para o login
                    </Link>
                </div>
            </div>
        </main>    
    );
}

export default function paginaVerificar(){
    return(
        <Suspense
        fallback={
            <main className="flex min-h-screen items-center justify-center bg-slate-950
            text-slate-300">
                Carregando...
            </main>
        }
        >
            <ConteudoVerificacao />
        </Suspense>
    );
}