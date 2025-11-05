/**
 * Notes: passport模块业务逻辑 
 * Date: 2020-10-14 07:48:00 
 */

const BaseService = require('./base_service.js');

const cloudBase = require('../../framework/cloud/cloud_base.js');
const UserModel = require('../model/user_model.js');
const CoachModel = require('../model/coach_model.js');

class PassportService extends BaseService {

	// 插入用户
	async insertUser(userId, mobile, name = '', joinCnt = 0) {
		// 判断是否存在
		let where = {
			USER_MINI_OPENID: userId
		}
		let cnt = await UserModel.count(where);
		if (cnt > 0) return;

		// 入库
		let data = {
			USER_MINI_OPENID: userId,
			USER_MOBILE: mobile,
			USER_NAME: name
		}
		await UserModel.insert(data);
	}

	// 插入教练
	async insertCoach(userId, mobile, name = '', gender = null) {
		// 判断是否存在
		let where = {
			COACH_MINI_OPENID: userId
		}
		let cnt = await CoachModel.count(where);
		if (cnt > 0) return;

		// 入库
		let data = {
			COACH_MINI_OPENID: userId,
			COACH_MOBILE: mobile,
			COACH_NAME: name,
			COACH_GENDER: gender
		}
		await CoachModel.insert(data);
	}

	/** 获取手机号码 */
	async getPhone(cloudID) {
		let cloud = cloudBase.getCloud();
		let res = await cloud.getOpenData({
			list: [cloudID], // 假设 event.openData.list 是一个 CloudID 字符串列表
		});
		if (res && res.list && res.list[0] && res.list[0].data) {

			let phone = res.list[0].data.phoneNumber;

			return phone;
		} else
			return '';
	}

	/** 取得我的用户信息 */
	async getMyDetail(userId) {
		// 先检查用户表
		let userWhere = {
			USER_MINI_OPENID: userId
		}
		let user = await UserModel.getOne(userWhere, 'USER_MOBILE,USER_NAME,USER_CITY,USER_TRADE,USER_WORK,USER_CLASS_HOUR,USER_GENDER');
		if (user) {
			return user;
		}

		// 再检查教练表
		let coachWhere = {
			COACH_MINI_OPENID: userId
		}
		let coach = await CoachModel.getOne(coachWhere, 'COACH_MOBILE,COACH_NAME,COACH_CITY,COACH_TRADE,COACH_WORK,COACH_GENDER');
		if (coach) {
			return coach;
		}

		return null;
	}

	/** 修改用户资料 */
	async editBase(userId, {
		mobile,
		name,
		trade,
		work,
		city,
		gender,
		role
	}) {
		// role: 1=用户, 2=教练员
		// 检查手机号是否已在用户表或教练表中存在
		let userWhere = {
			USER_MOBILE: mobile
		};
		let coachWhere = {
			COACH_MOBILE: mobile
		};
		let userExists = await UserModel.count(userWhere);
		let coachExists = await CoachModel.count(coachWhere);

		// 判断当前用户是否存在
		let userWhere2 = {
			USER_MINI_OPENID: userId
		};
		let coachWhere2 = {
			COACH_MINI_OPENID: userId
		};
		let isUser = await UserModel.count(userWhere2) > 0;
		let isCoach = await CoachModel.count(coachWhere2) > 0;

		// 如果是注册(既不是用户也不是教练)
		if (!isUser && !isCoach) {
			// 检查手机号是否已被使用
			if (userExists > 0 || coachExists > 0) {
				this.AppError('该手机号已被注册');
			}

			// 根据角色注册
			if (role == 2) {
				// 注册为教练员
				let data = {
					COACH_MINI_OPENID: userId,
					COACH_MOBILE: mobile,
					COACH_NAME: name,
					COACH_CITY: city,
					COACH_WORK: work,
					COACH_TRADE: trade,
					COACH_GENDER: gender
				};
				await CoachModel.insert(data);
			} else {
				// 注册为用户
				let data = {
					USER_MINI_OPENID: userId,
					USER_MOBILE: mobile,
					USER_NAME: name,
					USER_CITY: city,
					USER_WORK: work,
					USER_TRADE: trade,
					USER_GENDER: gender
				};
				await UserModel.insert(data);
			}
			return;
		}

		// 如果是用户,更新用户信息
		if (isUser) {
			// 检查手机号是否被其他用户或教练使用
			let userCheck = await UserModel.getOne(userWhere, 'USER_MINI_OPENID');
			if (userCheck && userCheck.USER_MINI_OPENID != userId) {
				this.AppError('该手机号已被其他用户使用');
			}
			if (coachExists > 0) {
				this.AppError('该手机号已被教练员使用');
			}

			let data = {
				USER_MOBILE: mobile,
				USER_NAME: name,
				USER_CITY: city,
				USER_WORK: work,
				USER_TRADE: trade,
				USER_GENDER: gender
			};
			await UserModel.edit(userWhere2, data);
		}

		// 如果是教练,更新教练信息
		if (isCoach) {
			// 检查手机号是否被其他教练或用户使用
			let coachCheck = await CoachModel.getOne(coachWhere, 'COACH_MINI_OPENID');
			if (coachCheck && coachCheck.COACH_MINI_OPENID != userId) {
				this.AppError('该手机号已被其他教练员使用');
			}
			if (userExists > 0) {
				this.AppError('该手机号已被用户使用');
			}

			let data = {
				COACH_MOBILE: mobile,
				COACH_NAME: name,
				COACH_CITY: city,
				COACH_WORK: work,
				COACH_TRADE: trade,
				COACH_GENDER: gender
			};
			await CoachModel.edit(coachWhere2, data);
		}
	}


}

module.exports = PassportService;