"use client";

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from '@/navigation';
import { useState, useTransition } from 'react';
import { Icon } from '@iconify/react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Button } from '@/components/ui/button';
import { useRecording } from '@/app/contexts/RecordingContext';

const languages = [
  { code: 'en', name: 'English', icon: 'circle-flags:us' },
  { code: 'es', name: 'Español', icon: 'circle-flags:es' },
  { code: 'ru', name: 'Русский', icon: 'circle-flags:ru' },
  { code: 'ko', name: '한국어', icon: 'circle-flags:kr' },
];

const ENTRANCE_ANIMATION_OVERRIDES = `
  .animate-reveal, .animate-fade-in-up { animation-duration: 0s !important; animation-delay: 0s !important; }
  .hero-3d-wrapper { animation-duration: 1ms, 0s !important; }
  [class*="starting:"] { transition-duration: 0s !important; transition-delay: 0s !important; }
`;
const ENTRANCE_ANIMATION_PAUSE_MS = 5000;

function skipEntranceAnimations() {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(ENTRANCE_ANIMATION_OVERRIDES);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  window.setTimeout(() => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((item) => item !== sheet);
  }, ENTRANCE_ANIMATION_PAUSE_MS);
}

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const { isIdle } = useRecording();

  const currentLanguage = languages.find(lang => lang.code === locale) || languages[0];

  const handleLanguageChange = (newLocale: 'en' | 'es' | 'ru' | 'ko') => {
    if (newLocale === locale) return;

    skipEntranceAnimations();
    startTransition(() => {
      const { search, hash } = window.location;
      router.replace(`${pathname}${search}${hash}`, { locale: newLocale, scroll: false });
    });

    setIsOpen(false);
  };

  return (
    <DropdownMenu.Root open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenu.Trigger asChild>
        <Button variant="outline" className='text-xs'
          disabled={isPending || !isIdle}
          aria-label={`Language: ${currentLanguage.name}`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <Icon icon={currentLanguage.icon} width="18" height="18" aria-hidden="true" />
          <span className="hidden sm:inline font-medium">{currentLanguage.code.toUpperCase()}</span>
          <Icon
            icon="solar:alt-arrow-down-linear"
            width="14"
            className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="min-w-40 bg-[#0a0a0a] border border-white/10 squircle-element shadow-xl p-1 z-50 animate-in fade-in slide-in-from-top-2 duration-200"
          sideOffset={5}
        >
          {languages.map((lang) => (
            <DropdownMenu.Item
              key={lang.code}
              onSelect={() => handleLanguageChange(lang.code as 'en' | 'es' | 'ru' | 'ko')}
              className={`flex items-center gap-3 px-3 py-2 text-sm squircle-element cursor-pointer outline-none transition-colors ${locale === lang.code ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              aria-current={locale === lang.code ? 'true' : undefined}
            >
              <Icon icon={lang.icon} width="20" height="20" aria-hidden="true" />
              <span className="flex-1">{lang.name}</span>
              {locale === lang.code && (
                <Icon icon="solar:check-circle-bold" width="16" className="text-green-400" aria-hidden="true" />
              )}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}