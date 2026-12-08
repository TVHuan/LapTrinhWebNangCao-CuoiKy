import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import {
  Role,
  updateAiProviderSettingSchema,
  type AiConnectionTestResult,
  type AiProviderSettingItem,
} from '@ltwnc/shared';
import { Roles } from '../../common/decorators/roles.decorator';
import { AiSettingsService } from './ai-settings.service';

export class UpdateAiProviderSettingDto extends createZodDto(updateAiProviderSettingSchema) {}

@ApiTags('Admin AI Settings')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/ai-settings')
export class AiSettingsController {
  constructor(private readonly aiSettings: AiSettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách cấu hình các nhà cung cấp AI (Gemini, ChatGPT, Claude)' })
  list(): Promise<AiProviderSettingItem[]> {
    return this.aiSettings.listAdmin();
  }

  @Patch(':provider')
  @ApiOperation({
    summary: 'Cập nhật API Key, model, bật/tắt và thứ tự ưu tiên của nhà cung cấp AI',
  })
  update(
    @Param('provider') provider: string,
    @Body() dto: UpdateAiProviderSettingDto,
  ): Promise<AiProviderSettingItem> {
    return this.aiSettings.updateProvider(provider, dto);
  }

  @Post(':provider/test')
  @ApiOperation({ summary: 'Kiểm tra kết nối trực tiếp tới API của nhà cung cấp AI' })
  test(@Param('provider') provider: string): Promise<AiConnectionTestResult> {
    return this.aiSettings.testProvider(provider);
  }
}
