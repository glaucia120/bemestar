import {
  Bold,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  RemoveFormatting,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { sanitizeEditorialHtml } from '../../shared/sanitize.ts';
import { isSafeExternalUrl, isSafeImageUrl } from '../../shared/types.ts';
import { api } from '../lib/api.ts';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  token: string;
}

export function RichTextEditor({ value, onChange, token }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [linkDialog, setLinkDialog] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkText, setLinkText] = useState('');

  const [imageDialog, setImageDialog] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [toolError, setToolError] = useState('');

  // Keep DOM synchronized only when external value changes (e.g., switching articles)
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (el.innerHTML !== value) {
      el.innerHTML = sanitizeEditorialHtml(value);
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    onChange(el.innerHTML);
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (sel && savedRangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  };

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const formatBlock = (tag: 'h2' | 'h3' | 'p' | 'blockquote') => {
    editorRef.current?.focus();
    document.execCommand('formatBlock', false, tag);
    emitChange();
  };

  const openLinkModal = () => {
    saveSelection();
    const sel = window.getSelection();
    setLinkText(sel ? sel.toString() : '');
    setLinkUrl('https://');
    setToolError('');
    setLinkDialog(true);
  };

  const insertLink = () => {
    const trimmed = linkUrl.trim();
    if (!isSafeExternalUrl(trimmed) && !trimmed.startsWith('/') && !trimmed.startsWith('mailto:')) {
      setToolError('Informe um link válido começando com https://, http:// ou /.');
      return;
    }
    restoreSelection();
    const el = editorRef.current;
    if (!el) return;

    const sel = window.getSelection();
    const anchor = document.createElement('a');
    anchor.href = trimmed;
    if (trimmed.startsWith('http')) {
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
    }
    anchor.textContent = linkText.trim() || trimmed;

    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(anchor);
      range.setStartAfter(anchor);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    } else {
      el.appendChild(anchor);
    }

    setLinkDialog(false);
    setToolError('');
    emitChange();
  };

  const openImageModal = () => {
    saveSelection();
    setImageUrl('');
    setImageAlt('');
    setImageCaption('');
    setToolError('');
    setImageDialog(true);
  };

  const handleUploadFile = async (file: File) => {
    setToolError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setToolError('Envie uma imagem JPG, PNG ou WebP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setToolError('A imagem deve ter no máximo 5 MB.');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Falha ao ler arquivo.'));
        reader.readAsDataURL(file);
      });
      const res = await api.uploadImage(token, dataUrl);
      setImageUrl(res.url);
    } catch (err) {
      setToolError(err instanceof Error ? err.message : 'Erro ao enviar imagem.');
    } finally {
      setUploading(false);
    }
  };

  const insertImage = () => {
    const trimmed = imageUrl.trim();
    if (!isSafeImageUrl(trimmed)) {
      setToolError('Envie um arquivo ou informe uma URL de imagem válida.');
      return;
    }
    restoreSelection();
    const el = editorRef.current;
    if (!el) return;

    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.src = trimmed;
    img.alt = imageAlt.trim();
    img.loading = 'lazy';
    figure.appendChild(img);

    if (imageCaption.trim()) {
      const figcaption = document.createElement('figcaption');
      figcaption.textContent = imageCaption.trim();
      figure.appendChild(figcaption);
    }

    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(figure);
      const afterP = document.createElement('p');
      afterP.innerHTML = '<br />';
      figure.after(afterP);
    } else {
      el.appendChild(figure);
    }

    setImageDialog(false);
    setToolError('');
    emitChange();
  };

  const ToolbarBtn = ({
    label,
    onClick,
    children,
  }: {
    label: string;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="inline-flex items-center justify-center w-8 h-8 rounded-[4px] text-[#2B3831] hover:bg-[#EBE4D6] hover:text-[#234C38] transition-colors"
    >
      {children}
    </button>
  );

  return (
    <div className="border border-[#D8C6A5] rounded-[6px] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center gap-1 px-2.5 py-2 bg-[#F5F1E8]/80 border-b border-[#D8C6A5]/70">
        <ToolbarBtn label="Título H2" onClick={() => formatBlock('h2')}>
          <Heading2 className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn label="Subtítulo H3" onClick={() => formatBlock('h3')}>
          <Heading3 className="w-4 h-4" />
        </ToolbarBtn>
        <button
          type="button"
          title="Parágrafo"
          onClick={() => formatBlock('p')}
          className="px-2 h-8 rounded-[4px] text-xs font-medium text-[#2B3831] hover:bg-[#EBE4D6] hover:text-[#234C38]"
        >
          P
        </button>

        <span aria-hidden="true" className="w-px h-5 bg-[#D8C6A5] mx-1" />

        <ToolbarBtn label="Negrito" onClick={() => exec('bold')}>
          <Bold className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn label="Itálico" onClick={() => exec('italic')}>
          <Italic className="w-4 h-4" />
        </ToolbarBtn>

        <span aria-hidden="true" className="w-px h-5 bg-[#D8C6A5] mx-1" />

        <ToolbarBtn label="Lista com marcadores" onClick={() => exec('insertUnorderedList')}>
          <List className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn label="Lista numerada" onClick={() => exec('insertOrderedList')}>
          <ListOrdered className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn label="Citação" onClick={() => formatBlock('blockquote')}>
          <Quote className="w-4 h-4" />
        </ToolbarBtn>

        <span aria-hidden="true" className="w-px h-5 bg-[#D8C6A5] mx-1" />

        <ToolbarBtn label="Inserir link" onClick={openLinkModal}>
          <Link2 className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn label="Inserir imagem" onClick={openImageModal}>
          <ImageIcon className="w-4 h-4" />
        </ToolbarBtn>
        <ToolbarBtn label="Limpar formatação" onClick={() => exec('removeFormat')}>
          <RemoveFormatting className="w-4 h-4" />
        </ToolbarBtn>
      </div>

      {linkDialog && (
        <div className="p-4 bg-[#F5F1E8] border-b border-[#D8C6A5]/70 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={linkText}
              onChange={(e) => setLinkText(e.target.value)}
              placeholder="Texto do link"
              className="rounded-[4px] border border-[#D8C6A5] bg-white px-3 py-2 text-sm"
            />
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
              className="rounded-[4px] border border-[#D8C6A5] bg-white px-3 py-2 text-sm"
            />
          </div>
          {toolError && <p className="text-xs text-[#8F2D2D]">{toolError}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={insertLink}
              className="px-4 py-1.5 text-xs font-medium rounded-[4px] bg-[#234C38] text-[#F5F1E8]"
            >
              Inserir link
            </button>
            <button
              type="button"
              onClick={() => setLinkDialog(false)}
              className="px-4 py-1.5 text-xs rounded-[4px] border border-[#D8C6A5] bg-white"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {imageDialog && (
        <div className="p-4 bg-[#F5F1E8] border-b border-[#D8C6A5]/70 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUploadFile(file);
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-[4px] border border-[#234C38] text-[#234C38] bg-white hover:bg-[#EBE4D6]"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploading ? 'Enviando...' : 'Enviar do computador'}
            </button>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="ou cole o endereço da imagem (/uploads/... ou https://...)"
              className="flex-1 min-w-[200px] rounded-[4px] border border-[#D8C6A5] bg-white px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={imageAlt}
              onChange={(e) => setImageAlt(e.target.value)}
              placeholder="Texto alternativo (acessibilidade/SEO)"
              className="rounded-[4px] border border-[#D8C6A5] bg-white px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={imageCaption}
              onChange={(e) => setImageCaption(e.target.value)}
              placeholder="Legenda opcional"
              className="rounded-[4px] border border-[#D8C6A5] bg-white px-3 py-2 text-sm"
            />
          </div>
          {toolError && <p className="text-xs text-[#8F2D2D]">{toolError}</p>}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={insertImage}
              className="px-4 py-1.5 text-xs font-medium rounded-[4px] bg-[#234C38] text-[#F5F1E8]"
            >
              Inserir imagem
            </button>
            <button
              type="button"
              onClick={() => setImageDialog(false)}
              className="px-4 py-1.5 text-xs rounded-[4px] border border-[#D8C6A5] bg-white"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={emitChange}
        aria-label="Editor de conteúdo do artigo"
        className="editorial-prose min-h-[340px] max-h-[600px] overflow-y-auto px-6 py-5 focus:outline-none"
      />
    </div>
  );
}
