import 'server-only';
import { cache } from 'react';
import { auth } from '@/auth';

/** One session/refresh evaluation per render; never a process-wide user cache. */
export const getServerSession = cache(() => auth());
