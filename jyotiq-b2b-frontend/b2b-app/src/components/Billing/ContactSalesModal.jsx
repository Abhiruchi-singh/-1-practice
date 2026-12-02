import React from 'react';
import { Modal } from '../ui';
import ContactSalesForm from '../shared/ContactSalesForm.jsx';

const ContactSalesModal = ({ open, onClose, title, subtitle, defaultSubject = 'Pricing Information' }) => (
  <Modal
    open={open}
    onClose={onClose}
    title={title}
    subtitle={subtitle}
    size="lg"
    headerAccent
    bodyClassName="px-4 py-4 sm:px-5 sm:py-5"
  >
    <ContactSalesForm defaultSubject={defaultSubject} />
  </Modal>
);

export default ContactSalesModal;
