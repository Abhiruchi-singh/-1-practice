/** Create Email Template page — guided tour (hi). */
export default {
  next: 'आगे',
  back: 'पीछे',
  done: 'समझ गया',
  progress: '{{current}} / {{total}}',
  guidedTourTitle: 'इस पेज के लिए त्वरित सुझाव',
  help: {
    details: 'सहायता: नाम और विषय',
    body: 'सहायता: ईमेल संदेश',
    preview: 'सहायता: लाइव पूर्वावलोकन',
  },
  steps: {
    details: {
      title: '1. नाम और विषय',
      description:
        'टेम्पलेट को आंतरिक नाम दें (सूची में सिर्फ आपको दिखेगा) और वह विषय पंक्ति जो प्राप्तकर्ता इनबॉक्स में देखेंगे। उदाहरण: order_confirmation — विषय: आपका ऑर्डर रास्ते में है!',
    },
    body: {
      title: '2. अपना ईमेल लिखें',
      description:
        'बोल्ड, सूची और लिंक के साथ संदेश लिखें। + Add variable से प्रत्येक प्राप्तकर्ता के लिए ईमेल व्यक्तिगत बनाएं। “How to use variable?” से त्वरित मार्गदर्शन देखें।',
    },
    preview: {
      title: '3. लाइव पूर्वावलोकन',
      description:
        'डेस्कटॉप या मोबाइल लेआउट देखें। जैसे-जैसे आप टाइप करेंगे, पूर्वावलोकन तुरंत अपडेट होगा।',
    },
  },
};
