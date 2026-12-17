import { Controller, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { type ButtonPressResult, Id } from '@tapdeck/shared';
import { AdminGuard } from '../auth/admin.guard';
import { ButtonPressService } from './button-press.service';

@Controller('buttons')
@UseGuards(AdminGuard)
export class ButtonTestController {
  constructor(private readonly presses: ButtonPressService) {}

  /** Executa a ação salva. Como no celular, quem pede não manda a ação. */
  @Post(':id/test')
  @HttpCode(200)
  test(@Param('id', { schema: Id }) id: string): Promise<ButtonPressResult> {
    return this.presses.test(id);
  }
}
