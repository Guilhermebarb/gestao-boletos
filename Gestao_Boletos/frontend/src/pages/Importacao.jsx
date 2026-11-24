import { useRef, useState } from 'react'
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle, X, FileText } from 'lucide-react'
import api from '../api'

function UploadCard({ titulo, descricao, endpoint, campos, aceitar = '.xlsx' }) {
  const inputRef = useRef(null)
  const [arquivo, setArquivo] = useState(null)
  const [estado, setEstado] = useState('idle') // idle | enviando | sucesso | erro
  const [resultado, setResultado] = useState(null)
  const [erro, setErro] = useState('')
  const [drag, setDrag] = useState(false)

  function selecionarArquivo(file) {
    if (!file) return
    const exts = aceitar.split(',').map(e => e.trim())
    if (!exts.some(ext => file.name.toLowerCase().endsWith(ext))) {
      setErro(`Apenas arquivos ${aceitar} são aceitos.`)
      return
    }
    setArquivo(file)
    setEstado('idle')
    setResultado(null)
    setErro('')
  }

  function onInputChange(e) {
    selecionarArquivo(e.target.files[0])
    e.target.value = ''
  }

  function onDrop(e) {
    e.preventDefault()
    setDrag(false)
    selecionarArquivo(e.dataTransfer.files[0])
  }

  async function enviar() {
    if (!arquivo) return
    setEstado('enviando')
    setErro('')
    const form = new FormData()
    form.append('arquivo', arquivo)
    try {
      const { data } = await api.post(endpoint, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setResultado(data)
      setEstado('sucesso')
    } catch (err) {
      setErro(err?.response?.data?.detail || 'Erro ao importar. Verifique o arquivo e tente novamente.')
      setEstado('erro')
    }
  }

  function limpar() {
    setArquivo(null)
    setEstado('idle')
    setResultado(null)
    setErro('')
  }

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 shrink-0">
          <FileSpreadsheet size={22} className="text-blue-600" />
        </div>
        <div>
          <h2 className="text-gray-800 font-bold text-base">{titulo}</h2>
          <p className="text-gray-500 text-sm mt-0.5">{descricao}</p>
        </div>
      </div>

      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
        onClick={() => !arquivo && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl px-6 py-8 text-center transition-colors
          ${drag ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}
          ${!arquivo ? 'cursor-pointer' : ''}`}
      >
        <input ref={inputRef} type="file" accept={aceitar} className="hidden" onChange={onInputChange} />

        {arquivo ? (
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <FileSpreadsheet size={18} className="text-green-600 shrink-0" />
              <span className="text-gray-800 text-sm truncate">{arquivo.name}</span>
              <span className="text-gray-400 text-xs shrink-0">
                {(arquivo.size / 1024).toFixed(0)} KB
              </span>
            </div>
            <button
              type="button"
              onClick={e => { e.stopPropagation(); limpar() }}
              className="text-gray-400 hover:text-gray-800 transition-colors shrink-0"
            >
              <X size={16} />
            </button>
          </div>
        ) : (
          <div>
            <Upload size={28} className="text-gray-300 mx-auto mb-2" />
            <p className="text-gray-500 text-sm">
              Arraste o arquivo aqui ou <span className="text-blue-600">clique para selecionar</span>
            </p>
            <p className="text-gray-300 text-xs mt-1">Somente .xlsx</p>
          </div>
        )}
      </div>

      {/* Resultado */}
      {estado === 'sucesso' && resultado && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
          <CheckCircle size={18} className="text-green-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            {campos.map(({ key, label }) =>
              resultado[key] !== undefined ? (
                <p key={key} className="text-green-700 text-sm">
                  <span className="font-semibold">{resultado[key]}</span> {label}
                </p>
              ) : null
            )}
          </div>
        </div>
      )}

      {(estado === 'erro' || erro) && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle size={18} className="text-red-500 shrink-0 mt-0.5" />
          <p className="text-red-700 text-sm">{erro}</p>
        </div>
      )}

      {/* Ação */}
      <button
        onClick={enviar}
        disabled={!arquivo || estado === 'enviando'}
        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2"
      >
        {estado === 'enviando' ? (
          <>
            <span className="animate-spin inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full" />
            Importando...
          </>
        ) : (
          <>
            <Upload size={16} />
            Importar
          </>
        )}
      </button>
    </div>
  )
}

export default function Importacao() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Importação</h1>
        <p className="text-gray-500 text-sm mt-0.5">Importe dados a partir das planilhas Excel ou PDF</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <UploadCard
          titulo="Base de Clientes"
          descricao="Importa clientes da aba BASE da planilha de controle. Registros já existentes são ignorados."
          endpoint="/importacao/base"
          campos={[
            { key: 'criados', label: 'clientes novos criados' },
            { key: 'atualizados', label: 'clientes existentes atualizados' },
            { key: 'ignorados', label: 'registros ignorados (carteira inválida)' },
          ]}
        />

        <UploadCard
          titulo="Controle Mensal"
          descricao="Importa situação, check, responsáveis e pendências da aba mensal (ex: 'MAIO 2026'). Cria os registros do mês se ainda não existirem."
          endpoint="/importacao/controle"
          campos={[
            { key: 'mes_referencia', label: 'mês importado' },
            { key: 'criados', label: 'registros criados' },
            { key: 'atualizados', label: 'registros atualizados' },
            { key: 'nao_encontrados', label: 'clientes não encontrados' },
          ]}
        />

        <UploadCard
          titulo="Particularidades (PDF OneNote)"
          descricao="Importa banco, taxa, checklist e observações de cada condomínio a partir do PDF exportado do OneNote."
          endpoint="/importacao/particularidades-pdf"
          aceitar=".pdf"
          campos={[
            { key: 'atualizados', label: 'condomínios atualizados' },
            { key: 'itens_criados', label: 'itens de checklist criados' },
            { key: 'nao_encontrados', label: 'não encontrados no sistema' },
          ]}
        />

        <UploadCard
          titulo="Calendário de Grupos"
          descricao="Importa ou atualiza o calendário de processamento e remessa por grupo da aba CalendárioBoleto2026."
          endpoint="/importacao/calendario"
          campos={[
            { key: 'importados', label: 'entradas de calendário importadas/atualizadas' },
          ]}
        />
      </div>
    </div>
  )
}
