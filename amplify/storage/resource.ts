import { defineStorage } from '@aws-amplify/backend';

export const storage = defineStorage({
  name: 'storyhubMedia',
  access: (allow) => ({
    'uploads/*': [
      allow.guest.to(['read']),
      allow.authenticated.to(['read', 'write']),
      allow.groups(['author', 'admin']).to(['read', 'write', 'delete']),
    ],
  }),
});
