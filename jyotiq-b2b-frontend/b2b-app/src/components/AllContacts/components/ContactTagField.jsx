import { useState, useEffect, useMemo, useRef } from 'react';
import { Plus, Tag, X } from 'lucide-react';
import { useLanguage } from '../../../i18n';
import { useFeedbackPopup } from '../../shared/feedbackPopup';
import { formatAllContactsText } from '../utils/allContactsText';

const ContactTagField = ({ tags, onChange, suggestedTags = [] }) => {
  const { t } = useLanguage();
  const ac = (key, replacements = {}) => formatAllContactsText(t, key, replacements);
  const popup = useFeedbackPopup();
  const [tagInput, setTagInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  const selectedLower = useMemo(() => new Set(tags.map((tag) => tag.toLowerCase())), [tags]);

  const unusedSuggestions = useMemo(
    () => suggestedTags.filter((tag) => !selectedLower.has(tag.toLowerCase())),
    [suggestedTags, selectedLower],
  );

  const filteredSuggestions = useMemo(() => {
    const query = tagInput.trim().toLowerCase();
    const pool = query
      ? unusedSuggestions.filter((tag) => tag.toLowerCase().includes(query))
      : unusedSuggestions;
    return pool.slice(0, 6);
  }, [tagInput, unusedSuggestions]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const addTags = (rawTags) => {
    const incoming = rawTags.map((tag) => tag.trim()).filter(Boolean);
    if (incoming.length === 0) return false;

    const nextTags = [...tags];
    const added = [];
    const duplicates = [];

    incoming.forEach((tag) => {
      const lower = tag.toLowerCase();
      if (nextTags.some((existing) => existing.toLowerCase() === lower)) {
        duplicates.push(tag);
        return;
      }
      nextTags.push(tag);
      added.push(tag);
    });

    if (added.length > 0) onChange(nextTags);
    if (duplicates.length > 0) {
      popup.info(
        duplicates.length === 1
          ? ac('tagsField.alreadyAddedOne', { tag: duplicates[0] })
          : ac('tagsField.alreadyAddedMany', { count: duplicates.length }),
      );
    }
    return added.length > 0;
  };

  const addFromInput = () => {
    const parts = tagInput.split(',').map((part) => part.trim()).filter(Boolean);
    if (parts.length === 0) return;
    addTags(parts);
    setTagInput('');
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const addSingleTag = (tag) => {
    addTags([tag]);
    setTagInput('');
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const removeTag = (index) => {
    onChange(tags.filter((_, i) => i !== index));
  };

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addFromInput();
      return;
    }
    if (e.key === ',') {
      e.preventDefault();
      const [first, ...rest] = tagInput.split(',');
      const trimmed = first.trim();
      if (trimmed) {
        addTags([trimmed]);
        setTagInput(rest.join(',').trim());
      }
      return;
    }
    if (e.key === 'Escape') {
      setTagInput('');
      setShowSuggestions(false);
      return;
    }
    if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  };

  const quickSuggestions = unusedSuggestions.slice(0, 10);

  return (
    <div ref={containerRef} className="rounded-xl border border-[#e9edef] bg-[#f8fafc] p-3 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold text-[#667781]">
          {tags.length > 0 ? ac('tagsField.tagsAdded', { count: tags.length }) : ac('tagsField.hint')}
        </p>
        {tags.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[10px] font-semibold text-[#667781] hover:text-[#f15c6d] transition-colors"
          >
            {ac('tagsField.clearAll')}
          </button>
        )}
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag, idx) => (
            <span
              key={`${tag}-${idx}`}
              className="inline-flex items-center gap-1.5 bg-[#dbeafe] text-[#1e40af] pl-2.5 pr-1.5 py-1 rounded-full text-[11px] font-semibold"
            >
              <Tag size={10} className="shrink-0 opacity-70" />
              {tag}
              <button
                type="button"
                onClick={() => removeTag(idx)}
                className="p-0.5 rounded-full text-[#1e40af]/70 hover:text-[#1e40af] hover:bg-[#bfdbfe] transition-colors"
                aria-label={ac('tagsField.removeTag', { tag })}
              >
                <X size={10} strokeWidth={3} />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="relative">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={tagInput}
            onChange={(e) => {
              setTagInput(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={handleInputKeyDown}
            placeholder={ac('tagsField.placeholder')}
            className="flex-1 min-w-0 px-3 py-2.5 bg-white border border-[#cbd5e1] rounded-lg text-[12px] text-[#111b21] placeholder:text-[#94a3b8] outline-none focus:border-[#1d4ed8] focus:ring-2 focus:ring-[#1d4ed8]/15 transition-all"
          />
          <button
            type="button"
            onClick={addFromInput}
            disabled={!tagInput.trim()}
            className="shrink-0 flex items-center gap-1 h-[38px] px-3.5 rounded-lg text-[12px] font-semibold text-white bg-[#1d4ed8] hover:bg-[#1e40af] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus size={12} />
            {ac('tagsField.add')}
          </button>
        </div>
        <p className="text-[10px] text-[#94a3b8] mt-1.5">{ac('tagsField.tip')}</p>

        {showSuggestions && filteredSuggestions.length > 0 && tagInput.trim() && (
          <div className="absolute left-0 right-12 top-full z-20 mt-1 rounded-lg border border-[#e9edef] bg-white shadow-lg overflow-hidden">
            {filteredSuggestions.map((tag) => (
              <button
                key={tag}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => addSingleTag(tag)}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-[12px] text-[#111b21] hover:bg-[#f0f9ff] transition-colors"
              >
                <Tag size={11} className="text-[#1d4ed8] shrink-0" />
                {tag}
              </button>
            ))}
          </div>
        )}
      </div>

      {quickSuggestions.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold text-[#667781] mb-1.5">{ac('tagsField.suggested')}</p>
          <div className="flex flex-wrap gap-1.5">
            {quickSuggestions.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => addSingleTag(tag)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-[#667781] bg-white border border-[#e9edef] hover:border-[#93c5fd] hover:text-[#1d4ed8] hover:bg-[#eff6ff] transition-colors"
              >
                <Plus size={10} />
                {tag}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ContactTagField;
