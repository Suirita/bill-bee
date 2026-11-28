"use client";

import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { Input } from "@/components/ui/input";
import { animations } from "@/lib/animation-config";

type ActivitySectorAutocompleteProps = {
  ariaLabel: string;
  id: string;
  name: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder: string;
  value: string;
};

export default function ActivitySectorAutocomplete({
  ariaLabel,
  id,
  name,
  onChange,
  options,
  placeholder,
  value,
}: ActivitySectorAutocompleteProps) {
  const listboxId = useId();
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const suggestions = useMemo(() => {
    const query = value.trim().toLocaleLowerCase();
    const matches = query
      ? options.filter((option) => option.toLocaleLowerCase().includes(query))
      : options;

    return matches.slice(0, 5);
  }, [options, value]);

  const chooseSuggestion = (suggestion: string) => {
    onChange(suggestion);
    setIsOpen(false);
    setActiveIndex(0);
  };

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
    >
      <Input
        aria-activedescendant={isOpen && suggestions.length ? `${listboxId}-${activeIndex}` : undefined}
        aria-autocomplete="list"
        aria-controls={isOpen ? listboxId : undefined}
        aria-expanded={isOpen}
        aria-label={ariaLabel}
        autoComplete="off"
        className="h-12 rounded-(--component-radius) border-black/12 bg-white/70 px-4 dark:border-white/12 dark:bg-white/6"
        id={id}
        name={name}
        onChange={(event) => {
          onChange(event.target.value);
          setActiveIndex(0);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={(event) => {
          if (!suggestions.length) return;

          if (event.key === "ArrowDown") {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((current) => (current + 1) % suggestions.length);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((current) => (current - 1 + suggestions.length) % suggestions.length);
          } else if (event.key === "Enter" && isOpen) {
            event.preventDefault();
            chooseSuggestion(suggestions[activeIndex]);
          } else if (event.key === "Escape") {
            setIsOpen(false);
          }
        }}
        placeholder={placeholder}
        role="combobox"
        value={value}
      />

      <AnimatePresence>
        {isOpen && suggestions.length ? (
          <motion.ul
            animate={{ opacity: 1, scale: 1, y: 0 }}
            aria-label={ariaLabel}
            className="absolute inset-x-0 top-[calc(100%+0.4rem)] z-30 overflow-hidden rounded-(--component-radius) border border-black/10 bg-[#fffdf8] p-1.5 shadow-(--component-shadow) dark:border-white/10 dark:bg-[#24241f]"
            exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.98, y: reduceMotion ? 0 : -4 }}
            id={listboxId}
            initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.98, y: reduceMotion ? 0 : -4 }}
            role="listbox"
            transition={{ duration: reduceMotion ? 0 : animations.select.popDurationMs / 1000 }}
          >
            {suggestions.map((suggestion, index) => (
              <li aria-selected={index === activeIndex} id={`${listboxId}-${index}`} key={suggestion} role="option">
                <button
                  className="w-full rounded-[calc(var(--component-radius)*0.7)] px-3 py-2 text-start text-sm transition-colors duration-(--motion-fast) hover:bg-[#f5c451] focus:bg-[#f5c451] focus:outline-none dark:hover:bg-[#3a3931] dark:focus:bg-[#3a3931]"
                  onClick={() => chooseSuggestion(suggestion)}
                  onMouseEnter={() => setActiveIndex(index)}
                  type="button"
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </motion.ul>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
