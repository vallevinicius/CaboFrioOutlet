import { OpenAPIRegistry, OpenApiGeneratorV31, extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import { SECTIONS } from '../services/access.js';

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();
registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
  description: 'Token JWT devolvido por POST /api/auth/login (validade de 7 dias).',
});

// ───────────────────────── Schemas (DTOs — nunca entidades do banco) ─────────────────────────

const Id = z.string().openapi({ example: 'cmu4stwin0000nknffustupxu' });
const Category = z.string().openapi({ description: 'Valor (key) de uma categoria cadastrada em /api/categories', example: 'camisas' });
const SalesChannel = z.enum(['retail', 'wholesale', 'both']).openapi({ description: 'Onde a peça é vendida: retail = só varejo (loja), wholesale = só atacado, both = nos dois', example: 'both' });
const OrderStatus = z.enum(['pendente', 'confirmado', 'enviado', 'entregue', 'cancelado']);

export const ErrorSchema = registry.register('Erro', z.object({ error: z.string().openapi({ example: 'Mensagem explicando o problema.' }) }));

const Product = registry.register(
  'Produto',
  z.object({
    id: Id,
    name: z.string().openapi({ example: 'Camisa Oversized' }),
    price: z.number().openapi({ example: 99.9 }),
    category: Category,
    subcategoryId: z.string().nullable().openapi({ description: 'Subcategoria (da mesma categoria) ou null' }),
    brand: z.string().optional().openapi({ example: 'Marca' }),
    image: z.string().openapi({ description: 'Foto de capa', example: '/uploads/capa.jpg' }),
    images: z.array(z.string()).openapi({ description: 'Fotos adicionais (até 8)' }),
    description: z.string(),
    isNew: z.boolean(),
    discountPercent: z.number().optional(),
    channel: SalesChannel,
    weightKg: z.number().openapi({ description: 'Peso da peça embalada, em kg (usado no frete)', example: 0.3 }),
    heightCm: z.number().openapi({ description: 'Altura da embalagem, em cm', example: 4 }),
    widthCm: z.number().openapi({ description: 'Largura da embalagem, em cm', example: 25 }),
    lengthCm: z.number().openapi({ description: 'Comprimento da embalagem, em cm', example: 30 }),
    sizes: z.array(z.string()).openapi({ example: ['P', 'M', 'G'] }),
    stock: z.record(z.string(), z.number().int()).openapi({ description: 'Quantidade por tamanho', example: { P: 3, M: 5, G: 0 } }),
  }),
);

const ProductInput = registry.register(
  'ProdutoEntrada',
  z.object({
    name: z.string().min(1),
    price: z.number().positive(),
    category: Category,
    subcategoryId: z.string().nullable().optional().openapi({ description: 'null limpa; ausente no PUT não mexe' }),
    brand: z.string().optional(),
    image: z.string().min(1),
    images: z.array(z.string()).max(8).optional().openapi({ description: 'Caminhos /uploads/... ou URLs http(s)' }),
    description: z.string().optional(),
    sizes: z.array(z.string()).min(1),
    stock: z.record(z.string(), z.number().int().min(0)),
    discountPercent: z.number().optional(),
    isNew: z.boolean().optional(),
    channel: SalesChannel.optional().openapi({ description: 'Padrão: both ao criar; ao editar, omitir mantém o canal atual' }),
    weightKg: z.number().positive().max(30).optional().openapi({ description: 'Até 30 kg. Ao criar, omitir usa o padrão da categoria; ao editar, omitir mantém o atual' }),
    heightCm: z.number().positive().max(105).optional().openapi({ description: 'Até 105 cm' }),
    widthCm: z.number().positive().max(105).optional().openapi({ description: 'Até 105 cm' }),
    lengthCm: z.number().positive().max(105).optional().openapi({ description: 'Até 105 cm' }),
  }),
);

const OpeningHours = z.object({ label: z.string().openapi({ example: 'Segunda a sábado' }), hours: z.string().openapi({ example: '09h às 19h' }) });

const Tier = z.object({
  minPieces: z.number().int().min(1).openapi({ example: 10 }),
  discountPercent: z.number().gt(0).max(90).openapi({ example: 5 }),
});

const Settings = registry.register(
  'Configuracoes',
  z.object({
    storeName: z.string(),
    freeShippingThreshold: z.number(),
    shippingFee: z.number(),
    originCep: z.string(),
    hasMelhorEnvioToken: z.boolean().openapi({ description: 'A loja está conectada à Melhor Envio. O token em si nunca é devolvido.' }),
    melhorEnvioSandbox: z.boolean(),
    announcementMessages: z.array(z.string()),
    brands: z.array(z.string()),
    whatsapp: z.string().openapi({ description: 'Só dígitos, com DDI', example: '5522999999999' }),
    contactEmail: z.string(),
    openingHours: z.array(OpeningHours),
    googlePlaceId: z.string(),
    tickerMessages: z.array(z.string()),
    storyTitle: z.string(),
    storyBody: z.string(),
    gaMeasurementId: z.string().openapi({ example: 'G-XXXXXXXXXX' }),
    metaPixelId: z.string(),
    wholesaleMinPieces: z.number().int().openapi({ description: 'Pedido mínimo do atacado, em peças', example: 10 }),
    wholesaleNotes: z.string().openapi({ description: 'Condições do atacado, uma por linha' }),
    wholesaleTiers: z.array(Tier).openapi({ description: 'Desconto por quantidade total de peças, em ordem crescente' }),
  }),
);

const SettingsUpdate = registry.register(
  'ConfiguracoesEntrada',
  z
    .object({
      storeName: z.string(),
      freeShippingThreshold: z.number().positive(),
      shippingFee: z.number().min(0),
      originCep: z.string(),
      melhorEnvioSandbox: z.boolean(),
      announcementMessages: z.array(z.string()),
      brands: z.array(z.string()),
      whatsapp: z.string().openapi({ description: 'DDD + número; vazio apaga.' }),
      contactEmail: z.string(),
      notificationEmail: z.string().openapi({ description: 'Quem recebe os avisos da loja (venda paga, atacado). Vazio = contactEmail' }),
      openingHours: z.array(OpeningHours).max(7),
      googlePlaceId: z.string(),
      tickerMessages: z.array(z.string().max(60)).max(8),
      storyTitle: z.string().max(80),
      storyBody: z.string().max(1200),
      gaMeasurementId: z.string().openapi({ example: 'G-XXXXXXXXXX' }),
      metaPixelId: z.string().openapi({ example: '1234567890' }),
      wholesaleMinPieces: z.number().int().min(1).max(10000),
      wholesaleNotes: z.string().max(1500),
      wholesaleTiers: z.array(Tier).max(8).openapi({ description: 'Quantidades únicas e desconto sempre crescente (até 90%).' }),
    })
    .partial(),
);

const HeroSlide = registry.register(
  'Banner',
  z.object({
    id: Id,
    image: z.string(),
    eyebrow: z.string(),
    title: z.string(),
    highlight: z.string(),
    subtitle: z.string(),
    ctaLabel: z.string(),
    order: z.number().int(),
    createdAt: z.string().datetime(),
  }),
);
const HeroSlideInput = registry.register(
  'BannerEntrada',
  z.object({
    image: z.string().min(1),
    title: z.string().min(1),
    eyebrow: z.string().optional(),
    highlight: z.string().optional(),
    subtitle: z.string().optional(),
    ctaLabel: z.string().optional(),
  }),
);

const OrderItem = z.object({
  id: Id,
  productId: Id.nullable(),
  productName: z.string(),
  image: z.string(),
  size: z.string(),
  quantity: z.number().int(),
  unitPrice: z.number(),
});
const Order = registry.register(
  'Pedido',
  z.object({
    id: Id,
    createdAt: z.string().datetime(),
    customerName: z.string(),
    customerContact: z.string().openapi({ description: 'E-mail do cliente' }),
    customerPhone: z.string().nullable().openapi({ description: 'Telefone/WhatsApp na hora da compra (só números). Pedidos antigos: null', example: '22999991234' }),
    customerCpf: z.string().nullable().openapi({ description: 'CPF na hora da compra (só números). Pedidos antigos: null', example: '00000000000' }),
    account: z
      .object({
        id: Id,
        name: z.string(),
        email: z.string(),
        cpf: z.string(),
        phone: z.string(),
        cep: z.string(),
        street: z.string(),
        number: z.string(),
        complement: z.string().nullable(),
        neighborhood: z.string(),
        city: z.string(),
        state: z.string(),
        createdAt: z.string().datetime(),
        linkedBy: z.enum(['account', 'email']).openapi({ description: 'account = pedido feito logado; email = achado pelo mesmo e-mail (pedido de visitante)' }),
      })
      .nullable()
      .optional()
      .openapi({ description: 'Cadastro do cliente (só na lista do admin)' }),
    items: z.array(OrderItem),
    total: z.number(),
    shippingCost: z.number(),
    shippingService: z.string().nullable(),
    status: OrderStatus,
    trackingCode: z.string().nullable().optional().openapi({ description: 'Código de rastreio (preenchido ao marcar enviado)', example: 'AA123456789BR' }),
    paymentStatus: z.string().nullable(),
    paymentStatusDetail: z.string().nullable().openapi({ description: 'Motivo informado pelo Mercado Pago', example: 'cc_rejected_other_reason' }),
    paymentMethod: z.string().nullable(),
    installments: z.number().int().nullable(),
    isWholesale: z.boolean().openapi({ description: 'Pedido feito pela página de atacado' }),
    wholesaleDiscountPercent: z.number().nullable().openapi({ description: 'Desconto por quantidade aplicado pelo servidor' }),
  }),
);

const ShippingAddress = z.object({
  cep: z.string().openapi({ example: '28905-000' }),
  street: z.string(),
  number: z.string(),
  complement: z.string().optional(),
  neighborhood: z.string(),
  city: z.string(),
  state: z.string().length(2).openapi({ example: 'RJ' }),
});
const OrderCreate = registry.register(
  'PedidoEntrada',
  z.object({
    customerName: z.string(),
    customerContact: z.string().openapi({ description: 'E-mail', example: 'cliente@exemplo.com' }),
    customerPhone: z.string().optional().openapi({ description: 'Telefone/WhatsApp. Obrigatório para visitante; logado usa o do cadastro', example: '(22) 99999-1234' }),
    customerCpf: z.string().optional().openapi({ description: 'CPF válido. Obrigatório para visitante; logado usa o do cadastro', example: '000.000.000-00' }),
    items: z
      .array(z.object({ productId: Id, size: z.string(), quantity: z.number().int().positive() }))
      .min(1)
      .openapi({ description: 'Os preços NÃO são enviados: o servidor usa o catálogo.' }),
    shippingAddress: ShippingAddress,
    shippingOptionId: z.number().int().optional(),
    wholesale: z.boolean().optional().openapi({
      description: 'Marca o pedido como atacado: o servidor exige o mínimo de peças e define o desconto pela quantidade. O percentual nunca é aceito do cliente.',
    }),
  }),
);

const User = registry.register(
  'Usuario',
  z.object({
    id: Id,
    name: z.string(),
    email: z.string(),
    cpf: z.string(),
    phone: z.string(),
    cep: z.string(),
    street: z.string(),
    number: z.string(),
    complement: z.string().nullable(),
    neighborhood: z.string(),
    city: z.string(),
    state: z.string(),
    isAdmin: z.boolean(),
    createdAt: z.string().datetime(),
  }),
);
const SectionKey = z.enum(SECTIONS).openapi({ description: 'Tela do painel', example: 'produtos' });
const AccessLevel = z.enum(['view', 'edit']).openapi({ description: 'view = só ver; edit = ver e alterar', example: 'edit' });

/** Usuário como o painel o recebe: com o que ele pode fazer em cada tela (lido do banco a cada chamada). */
const SessionUser = registry.register(
  'UsuarioSessao',
  User.extend({
    isSuperAdmin: z.boolean(),
    permissions: z.partialRecord(SectionKey, AccessLevel).openapi({ description: 'Telas liberadas. Tela ausente = sem acesso.', example: { produtos: 'edit', pedidos: 'view' } }),
  }),
);

const Role = registry.register(
  'PerfilAcesso',
  z.object({
    id: Id,
    name: z.string().openapi({ example: 'Estoquista' }),
    system: z.boolean().openapi({ description: 'Perfil de sistema (Administrador): não pode ser editado nem apagado' }),
    userCount: z.number().int().openapi({ description: 'Quantos usuários usam o perfil' }),
    permissions: z.array(z.object({ section: SectionKey, level: AccessLevel })),
  }),
);
const RoleInput = registry.register(
  'PerfilAcessoEntrada',
  z.object({
    name: z.string().min(1).max(40).openapi({ example: 'Estoquista' }),
    permissions: z.array(z.object({ section: SectionKey, level: AccessLevel })).openapi({ description: 'Uma entrada por tela; telas fora da lista ficam sem acesso' }),
  }),
);
const StaffMember = registry.register(
  'MembroEquipe',
  z.object({
    id: Id,
    name: z.string().openapi({ example: 'Maria' }),
    email: z.string().openapi({ example: 'maria@exemplo.com' }),
    isSuperAdmin: z.boolean(),
    role: z.object({ id: Id, name: z.string() }).nullable(),
    createdAt: z.string().datetime(),
  }),
);
const StaffInput = registry.register(
  'MembroEquipeEntrada',
  z.object({
    name: z.string().min(1).max(80).openapi({ example: 'Maria' }),
    email: z.string().email().openapi({ example: 'maria@exemplo.com' }),
    password: z.string().min(8).max(72).openapi({ description: 'Senha provisória (mín. 8 caracteres)', example: 'trocar-esta-senha' }),
    roleId: Id,
  }),
);
const StaffUpdate = registry.register(
  'MembroEquipeAtualizacao',
  z.object({ name: z.string().min(1).max(80).optional(), roleId: Id.optional(), password: z.string().min(8).max(72).optional() }).openapi({ description: 'Ao menos um campo' }),
);

const RegisterInput = registry.register(
  'CadastroEntrada',
  z.object({
    name: z.string(),
    email: z.string().openapi({ example: 'cliente@exemplo.com' }),
    password: z.string().min(6),
    cpf: z.string().openapi({ example: '000.000.000-00' }),
    phone: z.string(),
    cep: z.string(),
    street: z.string(),
    number: z.string(),
    complement: z.string().optional(),
    neighborhood: z.string(),
    city: z.string(),
    state: z.string().length(2),
  }),
);
const ProfileInput = registry.register('PerfilEntrada', RegisterInput.omit({ password: true, cpf: true }).partial());
const LoginInput = registry.register('LoginEntrada', z.object({ email: z.string(), password: z.string() }));
const AuthResponse = registry.register('AuthResposta', z.object({ token: z.string(), user: SessionUser }));

const ProductIds = registry.register('FavoritosLista', z.object({ productIds: z.array(Id) }));

const ReviewsResponse = registry.register(
  'Avaliacoes',
  z.object({
    configured: z.boolean(),
    rating: z.number().nullable(),
    total: z.number().int(),
    mapsUrl: z.string().nullable(),
    reviews: z.array(z.object({ author: z.string(), rating: z.number().int().min(1).max(5), text: z.string(), relativeTime: z.string() })),
  }),
);

const Overview = registry.register(
  'RelatorioVisaoGeral',
  z.object({
    overview: z.object({
      periodDays: z.number().int(),
      revenue: z.number(),
      paidOrders: z.number().int(),
      averageTicket: z.number(),
      pendingOrders: z.number().int(),
      cancelledOrders: z.number().int(),
      series: z.array(z.object({ date: z.string().openapi({ example: '2026-11-09' }), revenue: z.number(), orders: z.number().int() })),
      topProducts: z.array(z.object({ productId: Id.nullable(), name: z.string(), quantity: z.number().int(), revenue: z.number() })),
    }),
    lowStock: z.object({
      outOfStock: z.number().int(),
      lowStock: z.number().int(),
      items: z.array(z.object({ productId: Id, name: z.string(), size: z.string(), stock: z.number().int() })),
    }),
  }),
);

const WholesaleQuoteInput = registry.register(
  'AtacadoPedidoEntrada',
  z.object({
    name: z.string().min(2).max(80).openapi({ example: 'Nome do lojista' }),
    company: z.string().max(80).optional(),
    cnpj: z.string().optional().openapi({ description: 'Opcional; se vier, os dígitos verificadores são conferidos.', example: '00.000.000/0000-00' }),
    phone: z.string().openapi({ description: 'DDD + número', example: '(22) 99999-9999' }),
    email: z.string().openapi({ example: 'lojista@exemplo.com' }),
    city: z.string().max(60),
    state: z.string().length(2).openapi({ example: 'RJ' }),
    interests: z.array(Category).optional(),
    estimatedPieces: z.number().int().min(1).max(100000).optional(),
    message: z.string().max(1000).optional(),
    items: z
      .array(z.object({ productId: Id, size: z.string(), quantity: z.number().int().min(1) }))
      .max(200)
      .optional()
      .openapi({ description: 'Peças escolhidas no site. Preços e desconto são calculados pelo servidor.' }),
    consent: z.literal(true).openapi({ description: 'Aceite para ser contatado (LGPD). Obrigatório.' }),
    website: z.string().optional().openapi({ description: 'Campo-isca anti-robô: deixe vazio.' }),
  }),
);
const WholesaleQuote = registry.register(
  'AtacadoPedido',
  z.object({
    id: Id,
    createdAt: z.string().datetime(),
    name: z.string(),
    company: z.string(),
    cnpj: z.string(),
    phone: z.string(),
    email: z.string(),
    city: z.string(),
    state: z.string(),
    interests: z.array(Category),
    estimatedPieces: z.number().int().nullable(),
    message: z.string(),
    items: z.array(z.object({ productId: Id, name: z.string(), size: z.string(), quantity: z.number().int(), unitPrice: z.number() })),
    estimatedTotal: z.number().nullable(),
    discountPercent: z.number().nullable(),
    handled: z.boolean(),
  }),
);

const ShippingCalculateInput = registry.register(
  'FreteEntrada',
  z.object({ cep: z.string().openapi({ example: '28905-000' }), items: z.array(z.object({ productId: Id, quantity: z.number().int().positive() })).min(1) }),
);
const ShippingOptions = registry.register(
  'FreteOpcoes',
  z.object({
    options: z.array(z.object({ id: z.number().int(), name: z.string(), price: z.number(), deliveryTime: z.number().nullable(), company: z.string() })),
    usedFallback: z.boolean().openapi({ description: 'true quando a Melhor Envio não respondeu e foi usado o frete fixo.' }),
  }),
);

const PayInput = registry.register(
  'PagamentoEntrada',
  z.object({
    orderId: Id,
    payment_method_id: z.string().openapi({ example: 'pix' }),
    selectedPaymentMethod: z.string().optional().openapi({ example: 'bank_transfer' }),
    token: z.string().optional().openapi({ description: 'Token do cartão (Mercado Pago).' }),
    issuer_id: z.string().optional(),
    installments: z.number().int().optional(),
    payer: z.object({ email: z.string().optional(), identification: z.object({ type: z.string(), number: z.string() }).optional() }).optional(),
  }),
);
const PayResult = registry.register(
  'PagamentoResposta',
  z.object({
    status: z.string().optional(),
    statusDetail: z.string().optional(),
    orderId: Id,
    orderStatus: OrderStatus,
    paymentId: z.string().optional(),
    qrCode: z.string().optional(),
    qrCodeBase64: z.string().optional(),
    ticketUrl: z.string().optional(),
  }),
);

const MelhorEnvioStatus = registry.register(
  'MelhorEnvioStatus',
  z.object({
    configured: z.boolean().openapi({ description: 'Servidor pronto para conectar: credenciais do app e SITE_URL no .env' }),
    missing: z.array(z.enum(['credentials', 'siteUrl'])).openapi({ description: 'O que falta no .env do servidor' }),
    connected: z.boolean(),
    expiresAt: z.string().datetime().nullable().openapi({ description: 'Quando o acesso vence (é renovado sozinho)' }),
    needsReconnect: z.boolean().openapi({ description: 'Acesso vencido e sem como renovar: conectar de novo' }),
    sandbox: z.boolean(),
    redirectUri: z.string().nullable().openapi({ description: 'Precisa ser idêntico ao cadastrado no app da Melhor Envio. Nulo quando falta o SITE_URL' }),
  }),
);

// ───────────────────────── Helpers de rota ─────────────────────────

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
type Access = 'public' | 'auth' | 'admin';

interface RouteDoc {
  method: Method;
  path: string; // formato OpenAPI: /api/x/{id}
  tag: string;
  summary: string;
  access?: Access;
  params?: z.ZodObject<z.ZodRawShape>;
  query?: z.ZodObject<z.ZodRawShape>;
  body?: z.ZodType;
  bodyContent?: 'json' | 'multipart';
  ok: { status?: number; schema?: z.ZodType; description: string };
  errors?: number[];
}

const ERROR_TEXT: Record<number, string> = {
  400: 'Dados inválidos',
  401: 'Não autenticado',
  403: 'Sem permissão',
  404: 'Não encontrado',
  409: 'Conflito',
  422: 'Não processável',
  429: 'Muitas tentativas',
};

function doc(r: RouteDoc): void {
  const access = r.access ?? 'public';
  const errors = new Set(r.errors ?? []);
  if (access !== 'public') errors.add(401);
  if (access === 'admin') errors.add(403);
  const responses: Record<string, { description: string; content?: Record<string, { schema: z.ZodType }> }> = {
    [String(r.ok.status ?? 200)]: {
      description: r.ok.description,
      ...(r.ok.schema ? { content: { 'application/json': { schema: r.ok.schema } } } : {}),
    },
  };
  for (const code of errors) responses[String(code)] = { description: ERROR_TEXT[code] ?? 'Erro', content: { 'application/json': { schema: ErrorSchema } } };

  registry.registerPath({
    method: r.method,
    path: r.path,
    tags: [r.tag],
    summary: r.summary,
    ...(access !== 'public' ? { security: [{ bearerAuth: [] }] } : {}),
    request: {
      ...(r.params ? { params: r.params } : {}),
      ...(r.query ? { query: r.query } : {}),
      ...(r.body
        ? { body: { required: true, content: { [r.bodyContent === 'multipart' ? 'multipart/form-data' : 'application/json']: { schema: r.body } } } }
        : {}),
    },
    responses,
  });
}

const idParam = z.object({ id: Id });
const productIdParam = z.object({ productId: Id });

// ───────────────────────── Rotas ─────────────────────────

doc({ method: 'get', path: '/api/products', tag: 'Produtos', summary: 'Lista o catálogo', ok: { schema: z.array(Product), description: 'Produtos com estoque por tamanho' } });
doc({ method: 'post', path: '/api/products', tag: 'Produtos', summary: 'Cria um produto', access: 'admin', body: ProductInput, ok: { status: 201, schema: Product, description: 'Produto criado' }, errors: [400] });
doc({ method: 'put', path: '/api/products/{id}', tag: 'Produtos', summary: 'Edita um produto', access: 'admin', params: idParam, body: ProductInput, ok: { schema: Product, description: 'Produto atualizado' }, errors: [400, 404] });
doc({ method: 'put', path: '/api/products/{id}/stock', tag: 'Produtos', summary: 'Ajusta o estoque de um tamanho (cria o tamanho se ele ainda não existir; nome com até 20 caracteres)', access: 'admin', params: idParam, body: z.object({ size: z.string(), quantity: z.number().int().min(0) }), ok: { schema: Product, description: 'Produto atualizado' }, errors: [400, 404] });
doc({ method: 'delete', path: '/api/products/{id}/stock/{size}', tag: 'Produtos', summary: 'Remove um tamanho do produto (não remove o último)', access: 'admin', params: z.object({ id: Id, size: z.string().openapi({ example: 'GG' }) }), ok: { schema: Product, description: 'Produto atualizado' }, errors: [404, 409] });
doc({ method: 'delete', path: '/api/products/{id}', tag: 'Produtos', summary: 'Apaga um produto', access: 'admin', params: idParam, ok: { status: 204, description: 'Apagado' }, errors: [404] });

doc({ method: 'get', path: '/api/settings', tag: 'Configurações', summary: 'Configurações públicas da loja', ok: { schema: Settings, description: 'Configurações (sem segredos)' } });
doc({ method: 'get', path: '/api/settings/private', tag: 'Configurações', summary: 'Dados das configurações que não saem na API pública', access: 'admin', ok: { schema: z.object({ notificationEmail: z.string() }), description: 'E-mail que recebe os avisos da loja' } });
doc({ method: 'put', path: '/api/settings', tag: 'Configurações', summary: 'Atualiza as configurações', access: 'admin', body: SettingsUpdate, ok: { schema: Settings, description: 'Configurações atualizadas' }, errors: [400] });

const CategoryOut = registry.register(
  'Categoria',
  z.object({
    id: Id,
    key: z.string().openapi({ description: 'Valor gravado em Produto.category; não muda', example: 'calças' }),
    slug: z.string().openapi({ description: 'Endereço da página (/slug); não muda', example: 'calcas' }),
    name: z.string().openapi({ example: 'Calças' }),
    intro: z.string().openapi({ description: 'Frase do topo da página' }),
    description: z.string().openapi({ description: 'Descrição para o Google' }),
    image: z.string().openapi({ description: 'Foto do quadro na home', example: '/placeholders/cat-calcas.jpg' }),
    order: z.number().int(),
    active: z.boolean().openapi({ description: 'false = oculta no site' }),
  }),
);
const CategoryWithCount = CategoryOut.extend({ productCount: z.number().int() });
const CategoryFields = {
  name: z.string().min(1).max(60),
  intro: z.string().max(500).optional(),
  description: z.string().max(500).optional(),
  image: z.string().optional(),
};
const CategoryCreate = registry.register('CategoriaNova', z.object(CategoryFields));
const CategoryUpdate = registry.register('CategoriaEdicao', z.object({ ...CategoryFields, active: z.boolean() }));

doc({ method: 'get', path: '/api/categories', tag: 'Categorias', summary: 'Lista as categorias visíveis no site', ok: { schema: z.array(CategoryOut), description: 'Categorias ativas em ordem' } });
doc({ method: 'get', path: '/api/categories/all', tag: 'Categorias', summary: 'Lista todas as categorias (inclusive ocultas) com o número de peças', access: 'admin', ok: { schema: z.array(CategoryWithCount), description: 'Categorias em ordem' } });
doc({ method: 'post', path: '/api/categories', tag: 'Categorias', summary: 'Cria uma categoria (o endereço é gerado do nome)', access: 'admin', body: CategoryCreate, ok: { status: 201, schema: CategoryOut, description: 'Categoria criada' }, errors: [400, 409] });
doc({ method: 'put', path: '/api/categories/{id}', tag: 'Categorias', summary: 'Edita nome, textos, foto e visibilidade (key e slug não mudam)', access: 'admin', params: idParam, body: CategoryUpdate, ok: { schema: CategoryOut, description: 'Categoria atualizada' }, errors: [400, 404] });
doc({ method: 'patch', path: '/api/categories/{id}/move', tag: 'Categorias', summary: 'Sobe ou desce uma categoria na ordem', access: 'admin', params: idParam, body: z.object({ direction: z.enum(['up', 'down']) }), ok: { schema: z.array(CategoryOut), description: 'Nova ordem' }, errors: [400, 404] });
const SubcategoryOut = z.object({ id: Id, slug: z.string().openapi({ example: 'basicas' }), name: z.string().openapi({ example: 'Básicas' }), order: z.number().int(), active: z.boolean() });
const subIdParam = z.object({ subId: Id });
doc({ method: 'post', path: '/api/categories/{id}/subcategories', tag: 'Categorias', summary: 'Cria uma subcategoria (endereço ?tipo= gerado do nome)', access: 'admin', params: idParam, body: z.object({ name: z.string().min(1).max(60) }), ok: { status: 201, schema: SubcategoryOut, description: 'Subcategoria criada' }, errors: [400, 404, 409] });
doc({ method: 'put', path: '/api/categories/subcategories/{subId}', tag: 'Categorias', summary: 'Renomeia ou oculta uma subcategoria (o endereço não muda)', access: 'admin', params: subIdParam, body: z.object({ name: z.string().min(1).max(60), active: z.boolean() }), ok: { schema: SubcategoryOut, description: 'Subcategoria atualizada' }, errors: [400, 404] });
doc({ method: 'patch', path: '/api/categories/subcategories/{subId}/move', tag: 'Categorias', summary: 'Sobe ou desce uma subcategoria dentro da categoria', access: 'admin', params: subIdParam, body: z.object({ direction: z.enum(['up', 'down']) }), ok: { schema: z.object({ ok: z.boolean() }), description: 'Ordem atualizada' }, errors: [400, 404] });
doc({ method: 'delete', path: '/api/categories/subcategories/{subId}', tag: 'Categorias', summary: 'Apaga uma subcategoria sem produtos', access: 'admin', params: subIdParam, ok: { status: 204, description: 'Apagada' }, errors: [404, 409] });
doc({ method: 'delete', path: '/api/categories/{id}', tag: 'Categorias', summary: 'Apaga uma categoria sem produtos', access: 'admin', params: idParam, ok: { status: 204, description: 'Apagada' }, errors: [404, 409] });

doc({ method: 'get', path: '/api/hero-slides', tag: 'Banners', summary: 'Lista os banners da home', ok: { schema: z.array(HeroSlide), description: 'Banners em ordem' } });
doc({ method: 'post', path: '/api/hero-slides', tag: 'Banners', summary: 'Cria um banner', access: 'admin', body: HeroSlideInput, ok: { status: 201, schema: HeroSlide, description: 'Banner criado' }, errors: [400] });
doc({ method: 'put', path: '/api/hero-slides/{id}', tag: 'Banners', summary: 'Edita um banner', access: 'admin', params: idParam, body: HeroSlideInput, ok: { schema: HeroSlide, description: 'Banner atualizado' }, errors: [400, 404] });
doc({ method: 'patch', path: '/api/hero-slides/{id}/move', tag: 'Banners', summary: 'Sobe ou desce um banner na ordem', access: 'admin', params: idParam, body: z.object({ direction: z.enum(['up', 'down']) }), ok: { schema: z.array(HeroSlide), description: 'Nova ordem' }, errors: [400, 404] });
doc({ method: 'delete', path: '/api/hero-slides/{id}', tag: 'Banners', summary: 'Apaga um banner', access: 'admin', params: idParam, ok: { status: 204, description: 'Apagado' }, errors: [404] });

doc({ method: 'get', path: '/api/orders', tag: 'Pedidos', summary: 'Lista todos os pedidos', access: 'admin', ok: { schema: z.array(Order), description: 'Pedidos' } });
doc({ method: 'get', path: '/api/orders/mine', tag: 'Pedidos', summary: 'Pedidos do cliente logado', access: 'auth', ok: { schema: z.array(Order), description: 'Pedidos do usuário do token' } });
doc({ method: 'post', path: '/api/orders', tag: 'Pedidos', summary: 'Cria um pedido e reserva o estoque', body: OrderCreate, ok: { status: 201, schema: Order, description: 'Pedido pendente de pagamento' }, errors: [400] });
doc({ method: 'patch', path: '/api/orders/{id}/status', tag: 'Pedidos', summary: 'Muda o status de um pedido (enviado, entregue e cancelado avisam o cliente por e-mail)', access: 'admin', params: idParam, body: z.object({ status: OrderStatus, trackingCode: z.string().max(40).optional().openapi({ description: 'Letras, números e hífen; vazio limpa' }), notifyCustomer: z.boolean().optional().openapi({ description: 'Padrão true. false = não manda e-mail' }) }), ok: { schema: Order, description: 'Pedido atualizado' }, errors: [400, 404] });

doc({ method: 'get', path: '/api/checkout/config', tag: 'Checkout', summary: 'Chave pública do Mercado Pago', ok: { schema: z.object({ publicKey: z.string() }), description: 'Chave pública' } });
doc({ method: 'post', path: '/api/checkout/pay', tag: 'Checkout', summary: 'Paga um pedido pendente', body: PayInput, ok: { schema: PayResult, description: 'Resultado do pagamento' }, errors: [400, 404] });
doc({ method: 'get', path: '/api/checkout/orders/{id}/status', tag: 'Checkout', summary: 'Status público do pedido (usado no polling do Pix)', params: idParam, ok: { schema: z.object({ id: Id, status: OrderStatus, paymentStatus: z.string().nullable(), paymentStatusDetail: z.string().nullable(), total: z.number() }), description: 'Status' }, errors: [404] });
doc({ method: 'post', path: '/api/checkout/webhook', tag: 'Checkout', summary: 'Notificação do Mercado Pago', body: z.object({ type: z.string().optional(), data: z.object({ id: z.string() }).optional() }), ok: { description: 'Sempre 200 (evita reenvio em loop)' } });

doc({ method: 'post', path: '/api/shipping/calculate', tag: 'Frete', summary: 'Cotação de frete por CEP', body: ShippingCalculateInput, ok: { schema: ShippingOptions, description: 'Opções de frete' }, errors: [400] });
doc({ method: 'get', path: '/api/shipping/melhor-envio/status', tag: 'Frete', summary: 'Estado da conexão com a Melhor Envio (nunca devolve os tokens)', access: 'admin', ok: { schema: MelhorEnvioStatus, description: 'Estado da conexão e o endereço de retorno que precisa estar cadastrado no app' } });
doc({ method: 'post', path: '/api/shipping/melhor-envio/connect', tag: 'Frete', summary: 'Gera o link para autorizar a Melhor Envio (o painel abre esse link)', access: 'admin', ok: { schema: z.object({ url: z.string().url() }), description: 'Link de autorização' }, errors: [409] });
doc({ method: 'get', path: '/api/shipping/melhor-envio/callback', tag: 'Frete', summary: 'Retorno da Melhor Envio: valida o state, troca o código pelos tokens e volta ao painel', ok: { status: 302, description: 'Redireciona para /admin?frete=conectado, cancelado ou erro' } });
doc({ method: 'delete', path: '/api/shipping/melhor-envio', tag: 'Frete', summary: 'Desconecta a Melhor Envio (apaga os tokens)', access: 'admin', ok: { status: 204, description: 'Desconectado' } });

doc({ method: 'post', path: '/api/auth/register', tag: 'Conta', summary: 'Cria uma conta de cliente', body: RegisterInput, ok: { status: 201, schema: AuthResponse, description: 'Conta criada' }, errors: [400, 409, 429] });
doc({ method: 'post', path: '/api/auth/login', tag: 'Conta', summary: 'Entra na conta', body: LoginInput, ok: { schema: AuthResponse, description: 'Token e usuário' }, errors: [400, 401, 429] });
doc({ method: 'get', path: '/api/auth/me', tag: 'Conta', summary: 'Dados do usuário logado', access: 'auth', ok: { schema: z.object({ user: SessionUser }), description: 'Usuário, com isSuperAdmin e permissions' } });
doc({ method: 'put', path: '/api/auth/me', tag: 'Conta', summary: 'Atualiza o perfil', access: 'auth', body: ProfileInput, ok: { schema: z.object({ user: SessionUser }), description: 'Usuário atualizado' }, errors: [400, 409] });

doc({ method: 'get', path: '/api/users', tag: 'Clientes', summary: 'Lista os clientes', access: 'admin', ok: { schema: z.array(User), description: 'Usuários' } });

doc({ method: 'get', path: '/api/roles', tag: 'Equipe', summary: 'Lista os perfis de acesso (só admin supremo)', access: 'admin', ok: { schema: z.array(Role), description: 'Perfis' } });
doc({ method: 'post', path: '/api/roles', tag: 'Equipe', summary: 'Cria um perfil de acesso (só admin supremo)', access: 'admin', body: RoleInput, ok: { status: 201, schema: Role, description: 'Perfil criado' }, errors: [409, 422] });
doc({ method: 'get', path: '/api/roles/{id}', tag: 'Equipe', summary: 'Detalha um perfil (só admin supremo)', access: 'admin', params: idParam, ok: { schema: Role, description: 'Perfil' }, errors: [404] });
doc({ method: 'put', path: '/api/roles/{id}', tag: 'Equipe', summary: 'Edita nome e permissões de um perfil (só admin supremo)', access: 'admin', params: idParam, body: RoleInput, ok: { schema: Role, description: 'Perfil atualizado' }, errors: [404, 409, 422] });
doc({ method: 'delete', path: '/api/roles/{id}', tag: 'Equipe', summary: 'Apaga um perfil sem usuários (só admin supremo)', access: 'admin', params: idParam, ok: { status: 204, description: 'Apagado' }, errors: [404, 409] });

doc({ method: 'get', path: '/api/staff', tag: 'Equipe', summary: 'Lista a equipe do painel (só admin supremo)', access: 'admin', ok: { schema: z.array(StaffMember), description: 'Membros da equipe' } });
doc({ method: 'post', path: '/api/staff', tag: 'Equipe', summary: 'Cria um usuário da equipe com perfil (só admin supremo)', access: 'admin', body: StaffInput, ok: { status: 201, schema: StaffMember, description: 'Membro criado' }, errors: [409, 422] });
doc({ method: 'patch', path: '/api/staff/{id}', tag: 'Equipe', summary: 'Troca perfil, nome ou senha de um membro (só admin supremo)', access: 'admin', params: idParam, body: StaffUpdate, ok: { schema: StaffMember, description: 'Membro atualizado' }, errors: [404, 422] });
doc({ method: 'delete', path: '/api/staff/{id}', tag: 'Equipe', summary: 'Remove o acesso do membro à equipe (a conta de cliente continua)', access: 'admin', params: idParam, ok: { status: 204, description: 'Acesso removido' }, errors: [404] });

doc({ method: 'post', path: '/api/upload', tag: 'Upload', summary: 'Envia uma imagem (convertida para JPEG, até 8 MB)', access: 'admin', bodyContent: 'multipart', body: z.object({ image: z.string().openapi({ type: 'string', format: 'binary' }) }), ok: { status: 201, schema: z.object({ url: z.string().openapi({ example: '/uploads/uuid.jpg' }) }), description: 'URL da imagem' }, errors: [400] });

doc({ method: 'get', path: '/api/favorites', tag: 'Favoritos', summary: 'Favoritos do usuário logado', access: 'auth', ok: { schema: ProductIds, description: 'Ids dos produtos' } });
doc({ method: 'post', path: '/api/favorites/merge', tag: 'Favoritos', summary: 'Soma os favoritos do navegador aos da conta', access: 'auth', body: ProductIds, ok: { schema: ProductIds, description: 'Lista final' }, errors: [400] });
doc({ method: 'put', path: '/api/favorites/{productId}', tag: 'Favoritos', summary: 'Favorita um produto (idempotente)', access: 'auth', params: productIdParam, ok: { status: 204, description: 'Salvo' }, errors: [400, 404, 409] });
doc({ method: 'delete', path: '/api/favorites/{productId}', tag: 'Favoritos', summary: 'Remove dos favoritos', access: 'auth', params: productIdParam, ok: { status: 204, description: 'Removido' }, errors: [400] });

doc({ method: 'get', path: '/api/reviews', tag: 'Avaliações', summary: 'Avaliações do Google (cache de 6 h)', ok: { schema: ReviewsResponse, description: 'Vazio quando não configurado' } });

doc({ method: 'post', path: '/api/wholesale/quotes', tag: 'Atacado', summary: 'Envia um pedido de orçamento de atacado', body: WholesaleQuoteInput, ok: { status: 201, schema: z.object({ ok: z.literal(true) }), description: 'Pedido recebido' }, errors: [400, 429] });
doc({ method: 'get', path: '/api/wholesale/quotes', tag: 'Atacado', summary: 'Lista os pedidos de orçamento (dados pessoais)', access: 'admin', ok: { schema: z.array(WholesaleQuote), description: 'Pendentes primeiro, até 200' } });
doc({ method: 'patch', path: '/api/wholesale/quotes/{id}', tag: 'Atacado', summary: 'Marca um pedido como atendido ou pendente', access: 'admin', params: idParam, body: z.object({ handled: z.boolean() }), ok: { schema: WholesaleQuote, description: 'Pedido atualizado' }, errors: [400, 404] });

doc({ method: 'get', path: '/api/reports/overview', tag: 'Relatórios', summary: 'Vendas e estoque baixo', access: 'admin', query: z.object({ days: z.enum(['7', '30', '90']).optional().openapi({ description: 'Padrão 30' }) }), ok: { schema: Overview, description: 'Resumo do período' } });

doc({ method: 'get', path: '/api/health', tag: 'Sistema', summary: 'Verificação de saúde', ok: { schema: z.object({ ok: z.boolean() }), description: 'Servidor no ar' } });
registry.registerPath({
  method: 'get',
  path: '/img/{width}/{dir}/{file}',
  tags: ['Sistema'],
  summary: 'Foto em WebP na largura pedida (gerada na primeira vez e guardada em cache)',
  request: {
    params: z.object({
      width: z.enum(['480', '800', '1200']),
      dir: z.enum(['uploads', 'placeholders']),
      file: z.string().openapi({ example: 'cae59a8b-f70a-4cbc-a02a-24bdf8b6d503.jpg' }),
    }),
  },
  responses: { 200: { description: 'Imagem WebP', content: { 'image/webp': { schema: z.string().openapi({ format: 'binary' }) } } }, 404: { description: 'Largura, pasta ou arquivo inválido' } },
});
registry.registerPath({ method: 'get', path: '/robots.txt', tags: ['Sistema'], summary: 'robots.txt', responses: { 200: { description: 'Texto', content: { 'text/plain': { schema: z.string() } } } } });
registry.registerPath({ method: 'get', path: '/sitemap.xml', tags: ['Sistema'], summary: 'sitemap.xml com home, páginas e produtos', responses: { 200: { description: 'XML', content: { 'application/xml': { schema: z.string() } } } } });

export function buildOpenApiDocument() {
  return new OpenApiGeneratorV31(registry.definitions).generateDocument({
    openapi: '3.1.0',
    info: {
      title: 'API da Cabo Frio Outlet',
      version: '1.0.0',
      description:
        'API da loja. Rotas marcadas com cadeado exigem `Authorization: Bearer <token>`; as de administração exigem um usuário admin. Os exemplos usam dados fictícios.',
    },
    servers: [{ url: '/' }],
  });
}
