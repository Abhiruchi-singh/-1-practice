import { Avatar } from '../../ui';

const getContactProfileImage = (contact) => {
  const url = contact?.profile_image ?? contact?.profileImage ?? '';
  return typeof url === 'string' ? url.trim() : '';
};

const ContactAvatar = ({ contact, name, src, size = 'sm', className = '' }) => {
  const displayName = (name ?? contact?.contact_name ?? '').trim();
  const imageSrc = (src ?? getContactProfileImage(contact)).trim();

  return (
    <Avatar
      name={displayName}
      src={imageSrc || undefined}
      size={size}
      className={className}
    />
  );
};

export { getContactProfileImage };
export default ContactAvatar;
