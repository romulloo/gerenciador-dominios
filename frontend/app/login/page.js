"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { requisicaoApi, salvarToken } from "@/lib/api"

export default function PaginaLogin() {
    const router = useRouter();
    const [modoCadastro, setModoCadastro] = useState(false);
    const [nome, setNome] = useState("");
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [erro, setErro] = useState("");
    const [carregando, setCarregando] = useState(false);

    async function enviarFormulario(evento){
        evento.preventDefault();
        setErro("");
        setCarregando(true);

        try{
            if(modoCadastro){
                await requisicaoApi("/auth/cadastro", {
                    metodo: "POST",
                    corpo: {nome, email, senha},
                });
                router.push(`/verificar?email=${encodeURIComponent(email)}`);
                return;
            }

            const dados = await requisicaoApi("/auth/login", {
                metodo: "POST",
                corpo: { email, senha },
            });
            salvarToken(dados.access_token);
            router.push("/painel");
        } catch (e){
            if(e.status == 403){
                router.push(`/verificar?email=${encodeURIComponent(email)}`);
                return;
            }
            setErro(e.message);
        }finally{
            setCarregando(false);
        }
    }

    return(
        <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4
        text-slate-100">
            <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-8
            shadow-xl">
                <h1 className="text-2xl font-bold text-white">Getenciador de Domínios</h1>
                <p className="mt-1 text-sm text-slate-400">
                    {modoCadastro
                        ? "Crie sua conta para gerenciar e versionar domínios."
                        : "Entre com suas credenciais para acessar o painel."}
                </p>

                <form onSubmit={enviarFormulario} className="mt-6 space-y-4">
                    {modoCadastro &&(
                        <div>
                            <label className="mb-1 block text-sm text-slate-300">Nome</label>
                            <input
                            type="text"
                            required
                            minLength={2}
                            value={nome}
                            onChange={(e) => setNome(e.target.value)}
                            placeholder="Seu nome completo"
                            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2
                            text-sm text-white outline-none focus:border-blue-500"
                            />
                        </div>
                    )}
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
                        <label className="mb-1 block text-sm text-slate-300">Senha</label>
                        <input
                        type="password"
                        required
                        minLength={6}
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w=full rounded-lg border-slate-700 bg-slate-950 px-3 py-2
                        text-sm text-white outline-none focus:border-blue-500"
                        />
                    </div>

                    {erro && (
                        <div className="rounded-lg border border-red-600 bg-red-950/60 px-3 py-2 text-sm
                        text-red-300">
                            {erro}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={carregando}
                        className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white
                        transition hover:bg-blue-500 disabled:opacity-50"
                        >
                            {carregando ? "Processando..." : modoCadastro ? "Criar conta" : "Entrar"}
                    </button>
                </form>
                
                <div className="mt-5 flex items-center justify-between text-xs text-slate-400">
                    <button
                    type="button"
                    onClick={() =>{
                        setModoCadastro(!modoCadastro);
                        setErro("");
                    }}
                    className="text-blue-400 hover:underline"
                    >
                        {modoCadastro ? "Já tenho conta (Entrar)" : "Não tem conta? Cadastre-se"}
                    </button>
                    <Link href="/verificar" className="text-slate-400 hover:text-white">
                        Validar codigo
                    </Link>
                </div>
            </div>
        </main>
    );
}