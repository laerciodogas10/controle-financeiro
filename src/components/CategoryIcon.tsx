import type { Icon as TablerIcon } from '@tabler/icons-react'
import {
  IconToolsKitchen2, IconCar, IconShirt, IconScan, IconBeach, IconHeartbeat,
  IconHome, IconBook, IconCashBanknote, IconGift, IconTrendingUp, IconShieldStar,
  IconDots, IconPlane, IconBabyCarriage, IconBuildingBank, IconShoppingBag, IconBike,
  IconBone, IconNotebook, IconBriefcase, IconBrush, IconBus, IconCake,
  IconCalculator, IconCalendarMinus, IconVideo, IconCamera, IconCandy, IconShoppingCart,
  IconCoin, IconPaw, IconDeviceMobile, IconChartLine, IconBuildingChurch, IconBuildingFactory2,
  IconClipboardList, IconCoffee, IconMessageDots, IconCreditCard, IconDeviceDesktop, IconDiamond,
  IconBallBasketball, IconBarbell, IconMailbox, IconMoodSmile, IconMoodNerd, IconPoo,
  IconReportAnalytics, IconMovie, IconFlag, IconFlower, IconPaint, IconFridge,
  IconDeviceGamepad2, IconGasStation, IconGavel, IconGuitarPick, IconHanger, IconHeart,
  IconFirstAidKit, IconBed, IconUsers, IconMoodKid, IconCloud, IconKey,
  IconLamp, IconPencil, IconBulb, IconMap, IconGlassCocktail, IconMicrophone,
  IconHelmet, IconMusic, IconReceipt, IconFileText, IconFile, IconDeviceLandlinePhone,
  IconPill, IconPin, IconTrees, IconPokeball, IconPresentationAnalytics, IconRun,
  IconScale, IconSchool, IconPrinter, IconToolsKitchen3, IconBallFootball, IconBrandSpotify,
  IconRoute, IconStethoscope, IconBuildingStore, IconMicrowave, IconTrain, IconCarSuv,
  IconThumbUp, IconTie, IconDental, IconTrophy, IconChristmasTree, IconShieldCheck,
  IconCone, IconWallet, IconDeviceWatch, IconTools, IconUser, IconWorld,
  IconDroplet, IconBolt, IconFlame, IconCash,
} from '@tabler/icons-react'

type IconCmp = TablerIcon

// Ordem = ordem exibida no seletor de ícones
export const CATEGORY_ICONS: { key: string; label: string; Icon: IconCmp }[] = [
  { key: 'restaurante', label: 'Restaurante', Icon: IconToolsKitchen2 },
  { key: 'carro', label: 'Carro', Icon: IconCar },
  { key: 'roupa', label: 'Roupa', Icon: IconShirt },
  { key: 'scanner', label: 'Scanner', Icon: IconScan },
  { key: 'praia', label: 'Praia', Icon: IconBeach },
  { key: 'saude', label: 'Saúde', Icon: IconHeartbeat },
  { key: 'casa', label: 'Casa', Icon: IconHome },
  { key: 'livro', label: 'Livro', Icon: IconBook },
  { key: 'dinheiro', label: 'Dinheiro', Icon: IconCashBanknote },
  { key: 'presente', label: 'Presente', Icon: IconGift },
  { key: 'investimento', label: 'Investimento', Icon: IconTrendingUp },
  { key: 'seguro', label: 'Seguro', Icon: IconShieldStar },
  { key: 'outros', label: 'Outros', Icon: IconDots },
  { key: 'viagem', label: 'Viagem', Icon: IconPlane },
  { key: 'bebe', label: 'Bebê', Icon: IconBabyCarriage },
  { key: 'banco', label: 'Banco', Icon: IconBuildingBank },
  { key: 'compras', label: 'Compras', Icon: IconShoppingBag },
  { key: 'bicicleta', label: 'Bicicleta', Icon: IconBike },
  { key: 'osso', label: 'Pet', Icon: IconBone },
  { key: 'caderno', label: 'Caderno', Icon: IconNotebook },
  { key: 'trabalho', label: 'Trabalho', Icon: IconBriefcase },
  { key: 'limpeza', label: 'Limpeza', Icon: IconBrush },
  { key: 'onibus', label: 'Ônibus', Icon: IconBus },
  { key: 'festa', label: 'Festa', Icon: IconCake },
  { key: 'calculadora', label: 'Calculadora', Icon: IconCalculator },
  { key: 'agenda', label: 'Agenda', Icon: IconCalendarMinus },
  { key: 'video', label: 'Vídeo', Icon: IconVideo },
  { key: 'camera', label: 'Câmera', Icon: IconCamera },
  { key: 'doces', label: 'Doces', Icon: IconCandy },
  { key: 'mercado', label: 'Mercado', Icon: IconShoppingCart },
  { key: 'moeda', label: 'Moeda', Icon: IconCoin },
  { key: 'pet', label: 'Animal', Icon: IconPaw },
  { key: 'celular', label: 'Celular', Icon: IconDeviceMobile },
  { key: 'grafico', label: 'Gráfico', Icon: IconChartLine },
  { key: 'igreja', label: 'Igreja', Icon: IconBuildingChurch },
  { key: 'fabrica', label: 'Fábrica', Icon: IconBuildingFactory2 },
  { key: 'lista', label: 'Lista', Icon: IconClipboardList },
  { key: 'cafe', label: 'Café', Icon: IconCoffee },
  { key: 'mensagem', label: 'Mensagem', Icon: IconMessageDots },
  { key: 'cartao', label: 'Cartão', Icon: IconCreditCard },
  { key: 'computador', label: 'Computador', Icon: IconDeviceDesktop },
  { key: 'joias', label: 'Joias', Icon: IconDiamond },
  { key: 'esporte', label: 'Esporte', Icon: IconBallBasketball },
  { key: 'academia', label: 'Academia', Icon: IconBarbell },
  { key: 'correio', label: 'Correio', Icon: IconMailbox },
  { key: 'lazer', label: 'Lazer', Icon: IconMoodSmile },
  { key: 'estudo', label: 'Estudo', Icon: IconMoodNerd },
  { key: 'banheiro', label: 'Banheiro', Icon: IconPoo },
  { key: 'relatorio', label: 'Relatório', Icon: IconReportAnalytics },
  { key: 'cinema', label: 'Cinema', Icon: IconMovie },
  { key: 'bandeira', label: 'Bandeira', Icon: IconFlag },
  { key: 'flores', label: 'Flores', Icon: IconFlower },
  { key: 'reforma', label: 'Reforma', Icon: IconPaint },
  { key: 'geladeira', label: 'Geladeira', Icon: IconFridge },
  { key: 'jogos', label: 'Jogos', Icon: IconDeviceGamepad2 },
  { key: 'gasolina', label: 'Gasolina', Icon: IconGasStation },
  { key: 'juridico', label: 'Jurídico', Icon: IconGavel },
  { key: 'musica_instrumento', label: 'Instrumento', Icon: IconGuitarPick },
  { key: 'vestuario', label: 'Vestuário', Icon: IconHanger },
  { key: 'coracao', label: 'Coração', Icon: IconHeart },
  { key: 'farmacia', label: 'Farmácia', Icon: IconFirstAidKit },
  { key: 'hotel', label: 'Hotel', Icon: IconBed },
  { key: 'familia', label: 'Família', Icon: IconUsers },
  { key: 'filhos', label: 'Filhos', Icon: IconMoodKid },
  { key: 'nuvem', label: 'Nuvem', Icon: IconCloud },
  { key: 'aluguel', label: 'Aluguel', Icon: IconKey },
  { key: 'moveis', label: 'Móveis', Icon: IconLamp },
  { key: 'papelaria', label: 'Papelaria', Icon: IconPencil },
  { key: 'ideia', label: 'Ideia', Icon: IconBulb },
  { key: 'mapa', label: 'Mapa', Icon: IconMap },
  { key: 'bar', label: 'Bar', Icon: IconGlassCocktail },
  { key: 'microfone', label: 'Microfone', Icon: IconMicrophone },
  { key: 'moto', label: 'Moto', Icon: IconHelmet },
  { key: 'musica', label: 'Música', Icon: IconMusic },
  { key: 'recibo', label: 'Recibo', Icon: IconReceipt },
  { key: 'documento', label: 'Documento', Icon: IconFileText },
  { key: 'arquivo', label: 'Arquivo', Icon: IconFile },
  { key: 'telefone', label: 'Telefone', Icon: IconDeviceLandlinePhone },
  { key: 'remedio', label: 'Remédio', Icon: IconPill },
  { key: 'alfinete', label: 'Alfinete', Icon: IconPin },
  { key: 'natureza', label: 'Natureza', Icon: IconTrees },
  { key: 'brinquedo', label: 'Brinquedo', Icon: IconPokeball },
  { key: 'apresentacao', label: 'Apresentação', Icon: IconPresentationAnalytics },
  { key: 'corrida', label: 'Corrida', Icon: IconRun },
  { key: 'balanca', label: 'Balança', Icon: IconScale },
  { key: 'escola', label: 'Escola', Icon: IconSchool },
  { key: 'impressora', label: 'Impressora', Icon: IconPrinter },
  { key: 'lanche', label: 'Lanche', Icon: IconToolsKitchen3 },
  { key: 'futebol', label: 'Futebol', Icon: IconBallFootball },
  { key: 'streaming', label: 'Streaming', Icon: IconBrandSpotify },
  { key: 'rota', label: 'Rota', Icon: IconRoute },
  { key: 'medico', label: 'Médico', Icon: IconStethoscope },
  { key: 'loja', label: 'Loja', Icon: IconBuildingStore },
  { key: 'eletrodomestico', label: 'Eletrodoméstico', Icon: IconMicrowave },
  { key: 'trem', label: 'Trem', Icon: IconTrain },
  { key: 'taxi', label: 'Táxi', Icon: IconCarSuv },
  { key: 'curtir', label: 'Curtir', Icon: IconThumbUp },
  { key: 'social', label: 'Social', Icon: IconTie },
  { key: 'dentista', label: 'Dentista', Icon: IconDental },
  { key: 'premio', label: 'Prêmio', Icon: IconTrophy },
  { key: 'natal', label: 'Natal', Icon: IconChristmasTree },
  { key: 'protecao', label: 'Proteção', Icon: IconShieldCheck },
  { key: 'obra', label: 'Obra', Icon: IconCone },
  { key: 'carteira', label: 'Carteira', Icon: IconWallet },
  { key: 'relogio', label: 'Relógio', Icon: IconDeviceWatch },
  { key: 'servico', label: 'Serviço', Icon: IconTools },
  { key: 'pessoa', label: 'Pessoa', Icon: IconUser },
  { key: 'internet', label: 'Internet', Icon: IconWorld },
  // Extras para as categorias padrão (água, energia, gás, receita)
  { key: 'agua', label: 'Água', Icon: IconDroplet },
  { key: 'energia', label: 'Energia', Icon: IconBolt },
  { key: 'fogo', label: 'Gás', Icon: IconFlame },
  { key: 'receita', label: 'Receita', Icon: IconCash },
]

const ICON_MAP = new Map(CATEGORY_ICONS.map((i) => [i.key, i]))

// Converte os emojis antigos para o ícone equivalente
const LEGACY_EMOJI: Record<string, string> = {
  '🛒': 'mercado', '⚡': 'energia', '💧': 'agua', '⛽': 'gasolina', '📦': 'outros',
  '🏠': 'casa', '🍕': 'restaurante', '🚗': 'carro', '💊': 'remedio', '🎓': 'escola',
  '🛍️': 'compras', '🛍': 'compras', '🎮': 'jogos', '✈️': 'viagem', '✈': 'viagem',
  '🐾': 'pet', '💰': 'receita', '🛠️': 'servico', '🛠': 'servico', '🔥': 'fogo',
  '💸': 'dinheiro', '✨': 'outros',
}

export function resolveIconKey(value?: string): string {
  if (!value) return 'outros'
  if (ICON_MAP.has(value)) return value
  return LEGACY_EMOJI[value] || 'outros'
}

interface Props {
  name?: string
  size?: number
  stroke?: number
  className?: string
}

export function CategoryIcon({ name, size = 20, stroke = 1.6, className }: Props) {
  const entry = ICON_MAP.get(resolveIconKey(name))!
  const { Icon } = entry
  return <Icon size={size} stroke={stroke} className={className} aria-hidden="true" />
}

interface PickerProps {
  value: string
  onChange: (key: string) => void
}

export function CategoryIconPicker({ value, onChange }: PickerProps) {
  const selected = resolveIconKey(value)
  return (
    <div className="icon-picker-grid" role="listbox" aria-label="Escolha um ícone">
      {CATEGORY_ICONS.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          role="option"
          aria-selected={selected === key}
          aria-label={label}
          title={label}
          className={`icon-picker-item ${selected === key ? 'active' : ''}`}
          onClick={() => onChange(key)}
        >
          <Icon size={22} stroke={1.6} />
        </button>
      ))}
    </div>
  )
}
