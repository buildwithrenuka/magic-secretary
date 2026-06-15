import { toNextJsHandler } from 'corsair';
import { corsair } from '@/src/server/corsair';

const { GET, POST } = toNextJsHandler(corsair, { basePath: '/api/corsair' });

export { GET, POST };
