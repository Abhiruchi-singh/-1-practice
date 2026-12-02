/** Replace `{token}` placeholders in allContacts translation strings. */
export const formatAllContactsText = (t, key, replacements = {}) => {
  let text = String(t(`allContacts.${key}`) ?? '');
  Object.entries(replacements).forEach(([token, value]) => {
    text = text.replace(new RegExp(`\\{${token}\\}`, 'g'), String(value));
  });
  return text;
};
