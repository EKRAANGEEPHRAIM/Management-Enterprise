import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface RequestWithUser {
  user: {
    userId: string;
    email: string;
    name: string;
  };
}

export const CurrentUser = createParamDecorator(
  (data: keyof RequestWithUser['user'] | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    const user = request.user;
    return data ? user?.[data] : user;
  },
);
