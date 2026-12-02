import { useLanguage } from '../../../i18n';
import Button from '../../ui/Button';

const ContactTableActions = ({ contact, onEdit }) => {
  const { t } = useLanguage();

  return (
    <Button
      type="button"
      variant="primary"
      size="sm"
      onClick={(event) => {
        event.stopPropagation();
        onEdit?.(contact);
      }}
    >
      {t('allContacts.edit')}
    </Button>
  );
};

export default ContactTableActions;
