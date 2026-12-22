// "Ver por dentro": the requests behind the page, in the shop's side sheet.
import { mountBackstage } from '@trindade/api-console/backstage';
import { api } from '../lib/api/client';

mountBackstage(api);
