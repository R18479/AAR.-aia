export interface RetailSamplePreset {
  id: string;
  label: string;
  subtitle: string;
  fileName: string;
  csvContent: string;
}

export const RETAIL_SAMPLE_PRESETS: RetailSamplePreset[] = [
  {
    id: 'rede-multi-unidades-6lojas',
    label: 'Rede Multi-Unidades — 6 Lojas',
    subtitle: 'Mapa completo de perdas, ruptura e margem por filial',
    fileName: 'rede_6_unidades_perdas_operacao.csv',
    csvContent: `Codigo;Unidade;Formato_Regiao;Setor;Venda_RS;Perda_RS;Quebra_%;Meta_Quebra_%;Ruptura_%;Margem_Bruta_%;Divergencia_Inv_SKUs
L01;Loja 01 - Centro;Supermercado - Centro;FLV;42800,00;3680,80;8,60%;4,50%;6,80%;27,40%;24
L01;Loja 01 - Centro;Supermercado - Centro;Açougue;68500,00;3288,00;4,80%;2,20%;4,90%;21,50%;14
L01;Loja 01 - Centro;Supermercado - Centro;Mercearia;94200,00;1130,40;1,20%;0,80%;7,40%;18,20%;19
L02;Loja 02 - Barra Sul;Supermercado - Zona Sul;FLV;51200,00;2457,60;4,80%;4,50%;3,20%;31,20%;7
L02;Loja 02 - Barra Sul;Supermercado - Zona Sul;Açougue;74900,00;1797,60;2,40%;2,20%;2,80%;24,10%;5
L02;Loja 02 - Barra Sul;Supermercado - Zona Sul;Bebidas;62400,00;686,40;1,10%;1,00%;2,10%;19,80%;4
L03;Loja 03 - Atacarejo Norte;Atacarejo - Zona Norte;FLV;64500,00;4579,50;7,10%;4,00%;8,90%;18,60%;31
L03;Loja 03 - Atacarejo Norte;Atacarejo - Zona Norte;Açougue;112000,00;4592,00;4,10%;2,00%;7,20%;16,90%;22
L03;Loja 03 - Atacarejo Norte;Atacarejo - Zona Norte;Mercearia;248000,00;3968,00;1,60%;0,80%;9,40%;11,40%;38
L04;Loja 04 - Shopping Oeste;Hipermercado - Zona Oeste;Frios e Laticínios;58900,00;2473,80;4,20%;2,50%;4,60%;23,80%;15
L04;Loja 04 - Shopping Oeste;Hipermercado - Zona Oeste;Perfumaria;41300,00;1362,90;3,30%;1,10%;5,10%;28,90%;26
L04;Loja 04 - Shopping Oeste;Hipermercado - Zona Oeste;Padaria;36200,00;1737,60;4,80%;3,80%;3,90%;34,50%;8
L05;Loja 05 - Express Jardins;Vizinhança - Jardins;FLV;22400,00;761,60;3,40%;4,00%;1,90%;33,10%;2
L05;Loja 05 - Express Jardins;Vizinhança - Jardins;Perecíveis;31800,00;572,40;1,80%;2,20%;1,50%;29,40%;3
L05;Loja 05 - Express Jardins;Vizinhança - Jardins;Mercearia;48600,00;291,60;0,60%;0,80%;1,80%;22,60%;2
L06;Loja 06 - Atacarejo Rodovia;Atacarejo - Leste;Bebidas;138000,00;2898,00;2,10%;1,00%;5,80%;13,50%;18
L06;Loja 06 - Atacarejo Rodovia;Atacarejo - Leste;Açougue;96400,00;2602,80;2,70%;2,00%;4,20%;17,80%;11
L06;Loja 06 - Atacarejo Rodovia;Atacarejo - Leste;Mercearia;215000,00;1935,00;0,90%;0,80%;4,50%;12,80%;9`,
  },
  {
    id: 'perdas-flv-acougue',
    label: 'Quebra & Inventário — Turno A',
    subtitle: 'FLV, Açougue e Frios com desvio de meta',
    fileName: 'relatorio_perdas_inventario_turnoA.csv',
    csvContent: `Setor;Subcategoria;Venda_Dia_RS;Quebra_Conhecida_RS;Quebra_Desconhecida_RS;Quebra_Total_%;Meta_Quebra_%;Divergencia_Inventario_SKUs;Responsavel
FLV;Folhosas e Hortaliças;18450,00;1180,80;424,35;8,70%;4,50%;19;Encarregado FLV
FLV;Frutas Sazonais;29600,00;1420,80;562,40;6,70%;4,00%;14;Encarregado FLV
Açougue;Cortes Bovinos 1ª;54200,00;1355,00;1138,20;4,60%;2,20%;11;Líder Açougue
Açougue;Aves e Suínos;31800,00;540,60;222,60;2,40%;2,20%;4;Líder Açougue
Frios e Laticínios;Queijos Fatiados;22900,00;618,30;320,60;4,10%;2,50%;9;Líder Perecíveis
Frios e Laticínios;Iogurtes e Bebidas Lácteas;19400,00;291,00;97,00;2,00%;2,00%;3;Líder Perecíveis
Padaria;Produção Própria;16750,00;804,00;134,00;5,60%;3,80%;6;Encarregado Padaria
Mercearia Seca;Commodities (Arroz/Feijão/Óleo);68900,00;206,70;275,60;0,70%;0,80%;5;Líder Mercearia
Bebidas;Cervejas e Destilados;47300,00;141,90;804,10;2,00%;1,00%;16;Prevenção Perdas
Higiene e Limpeza;Perfumaria Alto Valor;24100,00;72,30;650,70;3,00%;1,10%;22;Prevenção Perdas
Bazar e Pet;Ração e Utilidades;15800,00;63,20;94,80;1,00%;1,10%;2;Líder Mercearia`,
  },
  {
    id: 'ruptura-atacarejo',
    label: 'Ruptura & Giro — Atacarejo L04',
    subtitle: 'SKUs curva A zerados e margem pressionada',
    fileName: 'ruptura_giro_atacarejo_loja04.csv',
    csvContent: `SKU;Produto;Categoria;Curva_ABC;Estoque_Sistema;Estoque_Gondola;Dias_Cobertura;Venda_Perdida_Est_RS;Margem_Bruta_%;Meta_Margem_%;Status_Reposicao
10482;Arroz Tipo 1 5kg (Fardo 6un);Mercearia;A;42;0;0,5;14800,00;9,40%;11,50%;Ruptura Gôndola
10915;Óleo de Soja 900ml (Cx 20un);Mercearia;A;0;0;0,0;19250,00;8,10%;10,00%;Ruptura Total
20341;Leite Integral UHT 1L (Cx 12un);Laticínios;A;185;0;1,2;16400,00;10,80%;12,00%;Travado no Pulmão
30877;Cerveja Pilsen Lata 350ml (Pack 12);Bebidas;A;310;24;1,8;9600,00;13,20%;14,50%;Baixo Abastecimento
40219;Detergente Líquido 500ml (Cx 24);Limpeza;A;0;0;0,0;6850,00;18,50%;19,00%;Pedido Atrasado CD
50112;Sabão em Pó 1,6kg;Limpeza;A;95;0;2,1;7420,00;16,90%;18,50%;Travado no Pulmão
60405;Café Torrado e Moído 500g;Mercearia;A;14;4;0,4;11300,00;12,10%;14,00%;Estoque Crítico
70288;Contra-Filé Peça Vácuo kg;Açougue;A;68;12;0,9;13900,00;19,40%;22,00%;Demora Desossa
80150;Papel Higiênico Folha Dupla 16un;Higiene;B;220;180;9,5;0,00;24,10%;22,00%;Abastecido
80912;Açúcar Cristal 5kg;Mercearia;A;160;110;4,8;0,00;11,90%;11,00%;Abastecido
90334;Refrigerante Cola 2L (Fardo 6);Bebidas;A;90;8;0,7;8950,00;14,00%;15,50%;Reposição Pendente`,
  },
  {
    id: 'frente-caixa-docas',
    label: 'Frente de Caixa & Docas — Diário',
    subtitle: 'Tempo de fila, cancelamentos e atraso em docas',
    fileName: 'operacao_caixas_docas_fechamento.csv',
    csvContent: `Faixa_Horario;PDVs_Ativos;PDVs_Previstos;Tempo_Medio_Fila_Min;Meta_Fila_Min;Cancelamentos_Cupom;Abandono_Carrinho_Est;Caminhoes_Fila_Doca;Tempo_Descarga_Min;Divergencia_NF_XML;Faturamento_Faixa_RS
07h-09h;12;14;4,2;6,0;8;2;4;58;1;84200,00
09h-11h;16;18;7,8;6,0;19;7;7;82;3;162500,00
11h-13h;18;22;12,4;6,0;34;18;9;104;4;238900,00
13h-15h;15;18;8,6;6,0;21;9;6;76;2;154300,00
15h-17h;17;20;9,2;6,0;24;11;5;68;1;189700,00
17h-19h;19;24;15,8;6,0;47;29;8;95;3;296400,00
19h-21h;14;16;10,1;6,0;28;14;2;45;0;174800,00`,
  },
];
