"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { obterToken } from "@/lib/api";

export default function PaginaInicial(){
  const router = useRouter();

  useEffect(() => {
    if(obterToken()){
      router.replace("/painel");
    }else{
      router.replace("/login");
    }
  }, [router]);

  return(
    <main className="flex min-h-screen items-center justify-center bg-slate-950 txt-slate-300">
      Carregando...
    </main>
  );
}