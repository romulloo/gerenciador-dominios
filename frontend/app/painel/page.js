"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { limparToken , obterToken, requisicaoApi } from "@/lib/api";

const FORM_INICIAL = {
    nome_dominio: "",
    ip_destino: "",
    tipo_dns: "A",
    status: "ativo",
    ssl_ativo: true,
    nota_alteracao: "Versão inicial",
};

export default function PaginaPainel() {
    const router = useRouter();
    const [usuario, setUsuario] = useState(null);
    const [dominios, setDominios] = useState([]);
    const [busca, setBusca] = useState("");
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");
    const [aviso, setAviso] = useState("");

    const [form, setForm] = useState(FORM_INICIAL);
    const [editandoId, setEditandoId] = useState(null);
    const [salvando, setSalvando] = useState(false);

    const [dominioValidar, setDominioValidar] = useState("");
    const [resultadoValidacao, setResultadoValidacao] = useState(null);
    const [validando, setValidando] = useState(false);

    const [modalDominio, setModalDominio] = useState(null);
    const [versoes, setVersoes] = useState([]);
    const [dominioExcluir, setDominioExcluir] = useState(null);

    function sair(){
        limparToken();
        router.replace("/login");
    }

    async function carregarDominios(termo = busca){
        const query = termo.trim() ? `?busca=${encodeURIComponent(termo.trim())}` : "";
        const lista = await requisicaoApi(`/dominios${query}`, { autenticado: true});
        setDominios(lista);
    }

    useEffect(() =>{
        async function iniciar(){
            if (!obterToken()){
                router.replace("/login");
                return;
            }
            try{
                const perfil = await requisicaoApi("/auth/eu", { autenticado: true});
                setUsuario(perfil);
                await carregarDominios("");
            }catch{
                sair();
            }finally{
                setCarregando(false);
            }
        }
        iniciar();
    }, []);

    async function salvadorDominio(evento) {
        evento.preventDefault();
        setErro("");
        setAviso("");
        setSalvando(true);

        try{
            if (editandoId){
                await requisicaoApi(`/dominios/${editandoId}`,{
                    metodo: "PUT",
                    autenticado: true,
                    corpo: {
                        ip_destino: form.ip_destino,
                        tipo_dns: form.tipo_dns,
                        status: form.status,
                        ssl_ativo: form.ssl_ativo,
                        nota_alteracao: form.nota_alteracao,

                    },
                });
                setAviso("Domínio atualizado e nova versão registrada.");
            }else{
                await requisicaoApi("/dominios", {
                    metodo: "POST",
                    autenticado: true,
                    corpo: form,
                });
                setAviso("Domínio cadastrado na versão v1.");
            }
            setForm(FORM_INICIAL);
            setEditandoId(null);
            await carregarDominios();
        }catch (e){
            setErro(e.message);
        }finally{
            setSalvando(false);
        }
        
    }

    function iniciarEdicao(item){
        setEditandoId(item.id);
        setForm({
            nome_dominio: item.nome_dominio,
            ip_destino: item.ip_destino,
            tipo_dns: item.tipo_dns,
            status: item.status,
            ssl_ativo: item.ssl_ativo,
            nota_alteracao: "",
        });
        setErro("");
        setAviso("");
    }

    async function validarAvulso(evento){
        evento.preventDefault();
        setErro("");
        setValidando(true);
        try{
            const res = await requisicaoApi("/dominios/validar", {
                metodo: "POST",
                autenticado: true,
                corpo: { dominio: dominioValidar },
            });
            setResultadoValidacao(res);
        }catch (e){
            setErro(e.message);
        }finally{
            setValidando(false);
        }
    }

    async function validarCadastrado(item){
        setErro("");
        setAviso("");
        try{
            const res = await requisicaoApi(`/dominios/${item.id}/validar`, {
                metodo: "POST",
                autenticado: true,
            });
            setResultadoValidacao(res);
            setAviso(`Validação concluída para ${item.nome_dominio}.`);
            await carregarDominios();
        }catch (e){
            setErro(e.message);
        }
    }
    async function abrirHistorico(item){
        setErro("");
        try{
            const lista = await requisicaoApi(`/dominios/${item.id}/versoes`, {
                autenticado: true,
            });
            setModalDominio(item);
            setVersoes(lista);
        }catch(e){
            setErro(e.message);
        }
    }
    async function restaurarVersao(numeroVersao){
        if (!modalDominio) return;
        setErro("");
        try{
            await requisicaoApi(
                `/dominios/${modalDominio.id}/restaurar/${numeroVersao}`,
                { metodo: "POST", autenticado: true}
            );
            setAviso(`Versão v${numeroVersao} restaurada com sucesso.`);
            setModalDominio(null);
            await carregarDominios();
        }catch (e) {
            setErro(e.message);
        }
    }

    async function removerDominio(){
        if (!dominioExcluir) return;
        setErro("");
        try{
            await requisicaoApi(`/dominios/${dominioExcluir.id}`, {
                metodo: "DELETE",
                autenticado: true,
            });
            setAviso(`Domínio ${dominioExcluir.nome_dominio} excluído.`);
            setDominioExcluir(null);
            await carregarDominios();
        }catch (e){
            setErro(e.message);
        }
    }

    if (carregando){
        return(
            <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
                Carregando painel...
            </main>
        );
    }

    return(
        <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
            <div className="mx-auto max-w-6x1 space-y-6">
                <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl
                border border-slate-800 bg-slate-900 p-5">
                    <div>
                        <h1 className="text-2x1 font-bold text-white">Gerenciador de Domínios</h1>
                        <p className="text-xs text-slate-400">
                            Logado como {usuario?.nome} ({usuario?.email})
                        </p>
                    </div>
                    <button
                    onClick={sair}
                    className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                    >
                        Sair
                    </button>
                </header>

                {erro && (
                    <div className="roudend-lg border border-red-800 bg-red-950/60 px-4 py-3 text-sm
                    text-red-300">
                        {erro}
                    </div>
                )}
                {aviso && (
                    <div className="rounded-lg border border-emerald-800 bg-emerald-950/60 px-4 py-3
                    text-sm text-emerald-300">
                        {aviso}
                    </div>
                )}

                <section className="rounded-xl border border-slate800 bg-slate-900 p-5">
                    <h2 className="text-lg font-semibold text-white">Validador de Domínio (DNS Real)</h2>
                    <form onSubmit={validarAvulso} className="mt-3 flex flex-wrap gap-3">
                        <input
                        type="text"
                        required
                        value={dominioValidar}
                        onChange={(e) => setDominioValidar(e.target.value)}
                        placeholder="Ex.: google.com ou suaempresa.com.br"
                        className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2
                        text-sm text-white outline-none focus:border-blue-500"
                        />
                        <button
                        type="submit"
                        disabled={validando}
                        className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white
                        hover:bg-blue-500 disabled:opacity-50"
                        >
                            {validando ? "Validando..." : "Validar DNS"}
                        </button>
                    </form>

                    {resultadoValidacao && (
                        <div className="mt-4 rounded-lg border border-slate-700 bg-slate-950 p-4
                        text-sm">
                            <p className="font-semibold text-white">
                                {resultadoValidacao.dominio} -{" "}
                                <span className={resultadoValidacao.valido ? "text-emerald-400" : 
                                "text-amber-400"}>
                                    {resultadoValidacao.mensagem}
                                </span>
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                                IPs (A): {resultadoValidacao.ips_encontrados?.join(", ") || "Nenhum"} |
                                NS:{" "}
                                {resultadoValidacao.registros_ns?.join(", ") || "Nenhum"}
                            </p>
                        </div>
                    )}
                </section>

                <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
                    <h2 className="text-lg font-semibold text-white">
                        {editandoId ? `Editar DOmínio (${form.nome_dominio})` : "Cadastrar Novo Domínio"}
                    </h2>
                    <form onSubmit={salvadorDominio} className="mt-4 grid gap-3 md:grid-cols-3">
                        <input
                          type="text"
                          required
                          disabled={Boolean(editandoId)}
                          value={form.nome_dominio}
                          onChange={(e) => setForm({ ...form, nome_dominio: e.target.value })}
                          placeholder="Domínio (ex.: empresa.com.br)"
                          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm
                          text-white disabled:opacity-50"
                        />
                        <input
                          type="text"
                          required
                          value={form.ip_destino}
                          onChange={(e) => setForm ({ ...form, ip_destino: e.target.value})}
                          placeholder="IP de destino (ex.: 172.217.30.110)"
                          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm
                          text-white"
                        />
                        <select
                        value={form.tipo_dns}
                        onChange={(e) => setForm({ ...form, tipo_dns: e.target.value })}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm
                        text-white"
                        >
                            <option value="A">tipo DNS: A</option>
                            <option value="AAAA">tipo DNS: AAAA</option>
                            <option value="CNAME">tipo DNS: CNAME</option>
                        </select>
                        <select 
                        value={form.status}
                        onChange={(e) => setForm({ ...form, status: e.target.value })}
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm
                        text-white"
                        >
                            <option value="ativo">Status: Ativo</option>
                            <option value="pendente">Status: Pendente</option>
                            <option value="inativo">Status: Inativo</option>
                        </select>
                        <input
                        type="text"
                        required
                        minLength={3}
                        value={form.nota_alteracao}
                        onChange={(e) => setForm({ ...form, nota_alteracao: e.target.value })}
                        placeholder="Nota da versão (ex.: Migração de servidor)"
                        className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm
                        text-white"
                        />
                        <label className="flex items-center gap-2 rounded-lg border border-slate-700
                        bg-slate-950 px-3 py-2 text-sm text-slate-300">
                            <input
                              type="checkbox"
                              checked={form.ssl_ativo}
                              onChange={(e) => setForm({...form,ssl_ativo: e.target.checked})}
                            />
                            SSL Ativo (HTTPS)
                        </label>

                        <div className="flex gap-2 md:col-span-3">
                            <button
                            type="submit"
                            disabled={salvando}
                            className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold
                            text-white hover:bg-emerald-500 disabled:opacity-50"
                            >
                                {salvando ? "Salvando..." : editandoId ? "Salvar nova versão" : "Cadastrar domínio"}
                            </button>
                            {editandoId && (
                                <button
                                type="button"
                                onClick={() => {
                                    setEditandoId(null);
                                    setForm(FORM_INICIAL);
                                }}
                                className="rounded-lg border border-slate-700 px-4 py-2 text-sm
                                text-slate-300 hover:bg-slate-800"
                                >
                                    Cancelar edição
                                </button>
                            )}
                        </div>
                    </form>
                </section>

                <section className="rounded-ls border border-slate-800 bg-slate-900 p-5">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-lg font-semibold text-white">
                            Domínios Cadastrados ({dominios.length})
                        </h2>
                        <div className="flex-gap2">
                            <input
                            type="text"
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                            placeholder="Buscar domínio..."
                            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5
                            text-sm text-white"
                            />
                            <button
                            onClick={() => carregarDominios(busca)}
                            className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm text-white
                            hover:bg-slate-700"
                            >
                                Filtrar
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                                <tr>
                                    <th className="py-2 pr-3">Domínio</th>
                                    <th className="py-2 pr-3">Versão</th>
                                    <th className="py-2 pr-3">IP / DNS</th>
                                    <th className="py-2 pr-3">Status</th>
                                    <th className="py-2 pr-3">Validação</th>
                                    <th className="py-2 test-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                {dominios.map((item) => (
                                    <tr key={item.id}>
                                        <td className="py-3 pr-3 font medium
                                        text-white">{item.nome_dominio}</td>
                                        <td className="py-3 pr-3">
                                            <span className="rounded bg-blue-950 px-2 py-0.5 text-xs font-semibold
                                            text-blue-300">
                                                v{item.versao_atual}
                                            </span>
                                        </td>
                                        <td className="py-3 pr3 text-slate-300">
                                            {item.ip_destino} ({item.tipo_dns})
                                        </td>
                                        <td className="py-3 pr-3 text-slate-300">
                                            {item.status} {item.ssl_ativo ? "• SSL" : ""}
                                        </td>
                                        <td className="py-3 pr-3 text-xs">
                                            {item.ultima_validacao_ok === null
                                            ? "Não verificado"
                                            : item.ultima_validacao_ok
                                            ? "DNS OK"
                                            : "Falha DNS"}
                                        </td>
                                        <td className="py-3 text-right space-x-2">
                                            <button
                                            onClick={() => validarCadastrado(item)}
                                            className="rounded bg-slat-800 px-2.5 py-1 text-xs text-blue-300
                                            hover:bg-slate-700"
                                            >
                                                Validar
                                            </button>
                                            <button
                                            onClick={() => iniciarEdicao(item)}
                                            className="rounded bg-slate-800 px-2.5 py-1 text-xs text-amber-300
                                            hover:bg-slate-700"
                                            >
                                                Editar
                                            </button>
                                            <button
                                            onClick={() => abrirHistorico(item)}
                                            className="rounded bg-slate-800 px-2.5 py-1 text-xs text-amber-300
                                            hover:bg-slate-700"
                                            >
                                                Versões
                                            </button>
                                            <button
                                            onClick={() => setDominioExcluir(item)}
                                            className="rounded bg-slate-800 px-2.5 py-1 text-xs text-red-300
                                            hover:bg-slate-700"
                                            >
                                                Excluir
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {dominios.length === 0 && (
                                    <tr>
                                        <td colSpan={6} className="py-6 text-center text-slate-500">
                                            Nenhum domínio encontrado.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            {modalDominio && (
                <div className="fixed inset-0 z-250 flex items-center justify-center bg-black/70
                p-4">
                    <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900
                    p-6">
                        <div className="flex items-center justify-between">
                            <h3 className="text-lg font-bold text-white">
                                Histórico de Versões - {modalDominio.nome_dominio}
                            </h3>
                            <button
                            onClick={() => setModalDominio(null)}
                            className="text-sm text-slate-400 hover:text-white"
                            >
                                Fechar
                            </button>
                        </div>
                        <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
                            {versoes.map((v) => (
                                <div
                                 key={v.id}
                                 className="flex flex-wrap item-center justify-between gap-3 rounded-lg
                                 border border-slate-800 bg-slate-950 p-3 text-sm"
                                >
                                 <div>
                                    <p className="font-semibold text-white">
                                        v{v.numero_versao} - {v.ip_destino} ({v.tipo_dns}) • {v.status}
                                    </p>
                                    <p className="text-xs text-slate-400">{v.nota_alteracao}</p>
                                    </div>
                                    {v.numero_versao !== modalDominio.versao_atual &&(
                                        <button
                                        onClick={() => restaurarVersao(v.numero_versao)}
                                        className="rounded bg-blue-600 px-3 py-1 text-xs font-semibold
                                        text-white hover:bg-blue-500"
                                        >
                                            Restaurar v{v.numero_versao}
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
            {dominioExcluir && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
                    <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6
                    shadow-2xl">
                        <h3 className="text-lg font-bold text-white">Confirmar exclusão</h3>
                        <p className="mt-2 text-sm text-slate-300">
                            Tem certeza que deseja excluir{" "}
                            <span className="font-semibold text-white">{dominioExcluir.nome_dominio}</span>{" "}
                            e todo o histórico de versões?
                        </p>
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                            type="button"
                            onClick={() => setDOminioExcluir(null)}
                            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300
                            hover:bg-slate-800">
                                Cancelar
                            </button>
                            <button
                            type="button"
                            onClick={removerDominio}
                            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white
                            hover:bg-red-500">
                                Sim, excluir
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </main>
    );
}