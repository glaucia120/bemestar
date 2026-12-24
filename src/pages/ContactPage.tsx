import { CheckCircle2, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { SiteSettings } from '../../shared/types.ts';
import { isSafeExternalUrl } from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { usePageSeo } from '../lib/seo.ts';

interface ContactPageProps {
  settings: SiteSettings;
  onNavigate: (path: string) => void;
}

export function ContactPage({ settings, onNavigate }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  usePageSeo({
    title: 'Contato | Glaucia Freitas',
    description:
      'Entre em contato com a equipe editorial de Glaucia Freitas para dúvidas sobre os livros, parcerias ou mensagens de leitores.',
    path: '/contato',
    canonicalBase: settings.canonical_url,
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.sendContact({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao enviar mensagem.');
    } finally {
      setSubmitting(false);
    }
  };

  const socialItems = [
    { label: 'Instagram', url: settings.social_instagram },
    { label: 'Facebook', url: settings.social_facebook },
    { label: 'YouTube', url: settings.social_youtube },
    { label: 'LinkedIn', url: settings.social_linkedin },
  ].filter((item) => isSafeExternalUrl(item.url));

  return (
    <div className="bg-[#FFF9EF] py-16 lg:py-24">
      <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
        <nav aria-label="Caminho de navegação" className="text-xs text-[#5E5C63] mb-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-[#54205F]"
          >
            Início
          </a>
          <span className="mx-2 text-[#78A928]" aria-hidden="true">
            /
          </span>
          <span className="text-[#54205F] font-medium">Contato</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          <div className="lg:col-span-5">
            <h1 className="font-serif text-[clamp(2.1rem,4vw,3.1rem)] font-medium leading-[1.15] text-[#54205F]">
              Contato
            </h1>
            <p className="mt-5 font-sans text-base leading-[1.8] text-[#303033]">
              Envie sua mensagem sobre os livros, leituras, convites ou sugestões de temas
              para os próximos artigos.
            </p>

            {settings.contact_email && (
              <div className="mt-8 pt-6 border-t border-[#E0CCE3] flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#78A928] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#5E5C63]">E-mail</p>
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="text-sm font-medium text-[#54205F] hover:text-[#41174A] underline underline-offset-4 decoration-[#78A928]"
                  >
                    {settings.contact_email}
                  </a>
                </div>
              </div>
            )}

            {socialItems.length > 0 && (
              <div className="mt-8 pt-6 border-t border-[#E0CCE3]">
                <p className="text-xs text-[#5E5C63] mb-3">Redes sociais</p>
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {socialItems.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#54205F] hover:underline underline-offset-4 decoration-[#78A928]"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7">
            <div className="bg-[#FFFFFF] border border-[#E0CCE3] rounded-[6px] p-7 sm:p-10">
              {sent ? (
                <div className="py-8 text-center">
                  <CheckCircle2
                    className="w-10 h-10 text-[#78A928] mx-auto mb-4 stroke-[1.5]"
                    aria-hidden="true"
                  />
                  <h2 className="font-serif text-2xl font-medium text-[#54205F]">
                    Mensagem enviada
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#303033] max-w-sm mx-auto">
                    Obrigada por entrar em contato. Sua mensagem foi recebida e registrada com
                    segurança.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSent(false)}
                    className="mt-7 rounded-[4px] border border-[#78A928] px-5 py-2.5 text-sm font-medium text-[#557A19] hover:bg-[#78A928] hover:text-[#FFFFFF] transition-colors"
                  >
                    Enviar outra mensagem
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contato-nome"
                        className="block text-sm font-medium text-[#54205F] mb-1.5"
                      >
                        Nome
                      </label>
                      <input
                        id="contato-nome"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-[4px] border border-[#E0CCE3] bg-[#FFF9EF]/60 px-4 py-2.5 text-sm text-[#303033] focus:border-[#54205F] focus:bg-[#FFFFFF] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="contato-email"
                        className="block text-sm font-medium text-[#54205F] mb-1.5"
                      >
                        E-mail
                      </label>
                      <input
                        id="contato-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full rounded-[4px] border border-[#E0CCE3] bg-[#FFF9EF]/60 px-4 py-2.5 text-sm text-[#303033] focus:border-[#54205F] focus:bg-[#FFFFFF] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contato-assunto"
                      className="block text-sm font-medium text-[#54205F] mb-1.5"
                    >
                      Assunto
                    </label>
                    <input
                      id="contato-assunto"
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Ex.: Dúvida sobre um livro"
                      className="w-full rounded-[4px] border border-[#E0CCE3] bg-[#FFF9EF]/60 px-4 py-2.5 text-sm text-[#303033] placeholder:text-[#5E5C63]/75 focus:border-[#54205F] focus:bg-[#FFFFFF] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contato-mensagem"
                      className="block text-sm font-medium text-[#54205F] mb-1.5"
                    >
                      Mensagem
                    </label>
                    <textarea
                      id="contato-mensagem"
                      rows={5}
                      required
                      minLength={10}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full rounded-[4px] border border-[#E0CCE3] bg-[#FFF9EF]/60 px-4 py-2.5 text-sm text-[#303033] focus:border-[#54205F] focus:bg-[#FFFFFF] focus:outline-none resize-y"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-sm text-[#6E1D45]">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center rounded-[4px] bg-[#54205F] px-8 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#41174A] disabled:opacity-60 transition-colors"
                  >
                    {submitting ? 'Enviando...' : 'Enviar mensagem'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
