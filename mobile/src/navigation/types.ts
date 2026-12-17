export type AuthStackParamList = {
  Login: undefined;
};

export type ProdutosStackParamList = {
  ProdutosLista: undefined;
  ProdutoDetalhe: {
    produtoId: number;
    nomeInicial?: string;
  };
};

export type AppTabParamList = {
  Produtos: undefined;
  Assinantes: undefined;
  Contas: undefined;
};
