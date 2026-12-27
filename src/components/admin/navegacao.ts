// ============================================================================
// O MAPA DO PAINEL
//
// Fonte única do menu: barra lateral (computador), menu e barra de baixo
// (celular) leem daqui. Antes eram duas listas soltas, "Gestão" e "Conteúdo",
// e o que é ajuste do aplicativo (banners, botões, pesos) ficava misturado com
// material de estudo, ou sem entrada nenhuma, caso do Copiloto.
//
// Só a ORGANIZAÇÃO muda: todo endereço continua o mesmo.
// ============================================================================

export interface ItemDoPainel {
  href: string;
  label: string;
  /** Uma linha, para dois nomes parecidos não se confundirem. */
  descricao: string;
  icon: string;
}

export interface AreaDoPainel {
  id: string;
  label: string;
  icon: string;
  itens: ItemDoPainel[];
}

export const AREAS: AreaDoPainel[] = [
  {
    id: "inicio",
    label: "Início",
    icon: "gauge",
    itens: [{ href: "/admin", label: "Visão geral", descricao: "Resumo de vendas e alunos", icon: "gauge" }]
  },
  {
    id: "alunos",
    label: "Alunos",
    icon: "user",
    itens: [
      { href: "/admin/usuarios", label: "Usuários", descricao: "Alunos, parceiros e professores", icon: "user" },
      { href: "/admin/matriculas", label: "Matrículas", descricao: "Liberar e bloquear acesso", icon: "check" },
      { href: "/admin/notificacoes", label: "Notificações", descricao: "Enviar avisos aos alunos", icon: "bell" },
      { href: "/admin/conquistas", label: "Conquistas", descricao: "Brasões já desbloqueados", icon: "trophy" }
    ]
  },
  {
    id: "vendas",
    label: "Vendas",
    icon: "money",
    itens: [
      { href: "/admin/vendas", label: "Vendas", descricao: "Quanto entrou no período", icon: "money" },
      { href: "/admin/repasses", label: "Repasses", descricao: "Quanto pagar e para quem", icon: "send" },
      { href: "/admin/planos", label: "Planos", descricao: "Preço, duração e benefícios", icon: "bag" },
      { href: "/admin/cupons", label: "Cupons", descricao: "Descontos e afiliados", icon: "ticket" }
    ]
  },
  {
    id: "estudo",
    label: "Estudo",
    icon: "book",
    itens: [
      { href: "/admin/trilha", label: "Cronograma", descricao: "O que estudar em cada dia", icon: "calendar" },
      { href: "/admin/cursos", label: "Aulas", descricao: "Videoaulas da biblioteca", icon: "video" },
      { href: "/admin/questoes", label: "Banco de Questões", descricao: "Todas as questões", icon: "target" },
      { href: "/admin/simulados", label: "Simulados", descricao: "Provas completas", icon: "clock" },
      { href: "/admin/atividades", label: "Atividades", descricao: "Listas menores de questões", icon: "note" },
      { href: "/admin/flashcards", label: "Flashcards", descricao: "Cartões de revisão", icon: "cards" },
      { href: "/admin/pdfs", label: "PDFs", descricao: "Resumos e materiais", icon: "file" },
      { href: "/admin/links", label: "Links externos", descricao: "Páginas parceiras", icon: "link2" }
    ]
  },
  {
    id: "configuracoes",
    label: "Configurações",
    icon: "gear",
    itens: [
      { href: "/admin/configuracoes", label: "Geral", descricao: "Contatos, simulados, livros e chaves", icon: "gear" },
      { href: "/admin/banners", label: "Banners", descricao: "Avisos no topo do app", icon: "image" },
      { href: "/admin/estudos", label: "Botões de Estudos", descricao: "Atalhos em Mais recursos", icon: "layers" },
      { href: "/admin/copiloto/pesos", label: "Pesos das matérias", descricao: "Quanto vale cada uma na prova", icon: "award" },
      { href: "/admin/copiloto", label: "Copiloto", descricao: "Recomendações recentes da IA", icon: "bot" }
    ]
  }
];

/**
 * O item da tela aberta. Vence o endereço mais longo, para
 * `/admin/copiloto/pesos` não acender também o Copiloto, e uma tela de dentro
 * (`/admin/usuarios/123`) acender Usuários.
 */
export function ondeEstou(caminho: string): { area: AreaDoPainel; item: ItemDoPainel } {
  let achado = { area: AREAS[0], item: AREAS[0].itens[0] };
  let tamanho = 0;
  for (const area of AREAS) {
    for (const item of area.itens) {
      const bate = caminho === item.href || (item.href !== "/admin" && caminho.startsWith(item.href + "/"));
      if (bate && item.href.length > tamanho) {
        achado = { area, item };
        tamanho = item.href.length;
      }
    }
  }
  return achado;
}
