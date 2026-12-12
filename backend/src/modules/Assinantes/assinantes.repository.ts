
import { Prisma } from "../../generated/prisma/client.js";
import { prisma } from "../../lib/prisma.js";


export interface AdicionarAssinanteDados {
  nome: string;
  email?: string | null;
  telefone?: string | null;
  dataInicio: Date;
  dataFim?: Date | null;
}

export interface deletarAssinanteDados {
    id : number;
};


export interface filtroAssinanteDados {
id? : number;
nome? : string;
email? :string;
telefone? :    string
datainicio? : string | Date;
datafim? : string | Date;
}


export async function criarAssinante(dados : AdicionarAssinanteDados){
    return prisma.assinantes.create({data : {
      nome: dados.nome,
      email: dados.email ?? null,
      telefone: dados.telefone ?? null,
      dataInicio: dados.dataInicio,
      dataFim: dados.dataFim ?? null,
    }});
};

export async function listarTodosAssinantes(){
    return prisma.assinantes.findMany();
};


export async function listarAssinantes(filtros: filtroAssinanteDados){
    const {nome,email,telefone } = filtros;
    const where :  Prisma.AssinantesWhereInput = {};


    if (nome) {
    where.nome = {contains : nome, mode: "insensitive"
    }
  }

  if (email ){
    where.email= email
  } 

  if (telefone){
    where.telefone = telefone
  }


  return prisma.assinantes.findMany({where})
}


export async function deletarAssinante(id :number) {
    return prisma.assinantes.delete({where : {id}});
    
}



