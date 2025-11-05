/**
 * Notes: passport模块控制器
 * Date: 2021-03-15 19:20:00 
 */

const BaseController = require('./base_controller.js');
const PassportService = require('../service/passport_service.js');
const contentCheck = require('../../framework/validate/content_check.js');
const timeUtil = require('../../framework/utils/time_util.js');
const util = require('../../framework/utils/util.js');
const config = require('../../config/config.js');

class PassportController extends BaseController {

	/** 取得我的用户信息 */
	async getMyDetail() {
		let service = new PassportService();
		return await service.getMyDetail(this._userId);
	}

	/** 获取手机号码 */
	async getPhone() {

		// 数据校验
		let rules = {
			cloudID: 'must|string|min:1|max:200|name=cloudID',
		};

		// 取得数据
		let input = this.validateData(rules);


		let service = new PassportService();
		return await service.getPhone(input.cloudID);
	}




	/** 修改用户资料 */
	async editBase() {
		// 先进行字段转换，将formName等字段转换为name等字段（兼容两种字段名）
		// 优先使用formName等字段（前端总是发送这些字段），如果没有再使用name等字段
		let request = this._request;
		let convertedRequest = {
			name: request.formName !== undefined ? request.formName : request.name,
			mobile: request.formMobile !== undefined ? request.formMobile : request.mobile,
			city: request.formCity !== undefined ? request.formCity : request.city,
			work: request.formWork !== undefined ? request.formWork : request.work,
			trade: request.formTrade !== undefined ? request.formTrade : request.trade,
			gender: request.formGender !== undefined ? request.formGender : (request.gender !== undefined ? request.gender : undefined),
			role: request.formRole !== undefined ? request.formRole : (request.role !== undefined ? request.role : undefined)
		};

		// 临时替换_request以进行校验
		let originalRequest = this._request;
		this._request = convertedRequest;

		// 数据校验
		let rules = {
			name: 'must|string|min:1|max:20',
			mobile: 'must|mobile|name=手机',
			city: 'string|max:100|name=所在城市',
			work: 'string|max:100|name=所在单位',
			trade: 'string|max:100|name=行业领域',
			gender: 'int|name=性别',
			role: 'int|name=身份',
		};

		// 取得数据
		let input = this.validateData(rules);

		// 恢复原始_request
		this._request = originalRequest;

		// 内容审核
		await contentCheck.checkTextMultiClient(input);

		// 使用转换后的数据
		let data = {
			name: input.name,
			mobile: input.mobile,
			city: input.city,
			work: input.work,
			trade: input.trade,
			gender: input.gender !== undefined ? input.gender : null,
			role: input.role !== undefined ? input.role : null
		};

		let service = new PassportService();
		return await service.editBase(this._userId, data);
	}

}

module.exports = PassportController;