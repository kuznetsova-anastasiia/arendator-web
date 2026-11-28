import { ApiProperty } from '@nestjs/swagger';

import { UserView } from '../users/user.view.js';
import type { Session } from './auth.service.js';

export class SessionView {
  @ApiProperty()
  accessToken: string;

  @ApiProperty({ description: 'Access token lifetime in seconds' })
  expiresIn: number;

  @ApiProperty({ type: UserView })
  user: UserView;
}

export function toSessionView(session: Session): SessionView {
  return {
    accessToken: session.accessToken,
    expiresIn: session.expiresIn,
    user: session.user,
  };
}
