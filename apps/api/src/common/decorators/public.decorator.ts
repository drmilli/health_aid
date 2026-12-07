import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiExtension } from '@nestjs/swagger';
export const PUBLIC_ROUTE = 'publicRoute';
/** No sign-in needed. The OpenAPI marker lets scripts/openapi.mjs drop the bearer requirement from the spec. */
export const Public = () => applyDecorators(SetMetadata(PUBLIC_ROUTE, true), ApiExtension('x-public', true));
