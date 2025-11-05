/**
 * Notes: 测试模块控制器
 * Date: 2021-03-15 19:20:00 
 */

const BaseController = require('../base_controller.js'); 
const config = require('../../../config/config.js');
const CoachModel = require('../../model/coach_model.js');
const timeUtil = require('../../../framework/utils/time_util.js');

class TestController {

	async test() {
		console.log('1111')
	 
		let userId = 'userid3243l4l3j24324324';

		console.log(__filename); 
	}

	/** 添加测试教练数据 */
	async addTestCoaches() {
		console.log('开始添加测试教练数据...');

		// 第一条教练数据
		let coach1 = {
			COACH_MINI_OPENID: 'test_coach_001_' + timeUtil.time(),
			COACH_NAME: '张教练',
			COACH_MOBILE: '13800001001',
			COACH_GENDER: 1, // 1=男
			COACH_CITY: '北京市',
			COACH_WORK: '体育训练中心',
			COACH_TRADE: '田径教练',
			COACH_STATUS: 1, // 1=正常
			COACH_DESC: [
				{ type: 'text', val: '拥有10年以上的教学经验，擅长田径训练。' },
				{ type: 'text', val: '曾培养多名优秀运动员，获得多项荣誉。' }
			],
			COACH_PROJECT_IDS: [],
			COACH_LOGIN_CNT: 0
		};

		// 第二条教练数据
		let coach2 = {
			COACH_MINI_OPENID: 'test_coach_002_' + timeUtil.time(),
			COACH_NAME: '李教练',
			COACH_MOBILE: '13800001002',
			COACH_GENDER: 0, // 0=女
			COACH_CITY: '上海市',
			COACH_WORK: '健身俱乐部',
			COACH_TRADE: '健身教练',
			COACH_STATUS: 1, // 1=正常
			COACH_DESC: [
				{ type: 'text', val: '专业健身教练，拥有国家二级运动员证书。' },
				{ type: 'text', val: '擅长力量训练和形体塑造，帮助学员达成健身目标。' }
			],
			COACH_PROJECT_IDS: [],
			COACH_LOGIN_CNT: 0
		};

		try {
			// 检查是否已存在
			let where1 = { COACH_MOBILE: coach1.COACH_MOBILE };
			let where2 = { COACH_MOBILE: coach2.COACH_MOBILE };
			
			let exists1 = await CoachModel.count(where1);
			let exists2 = await CoachModel.count(where2);

			if (exists1 > 0) {
				console.log('教练1已存在，跳过插入');
			} else {
				await CoachModel.insert(coach1);
				console.log('教练1插入成功:', coach1.COACH_NAME);
			}

			if (exists2 > 0) {
				console.log('教练2已存在，跳过插入');
			} else {
				await CoachModel.insert(coach2);
				console.log('教练2插入成功:', coach2.COACH_NAME);
			}

			return {
				code: 0,
				msg: '教练数据添加成功',
				data: {
					coach1: coach1.COACH_NAME,
					coach2: coach2.COACH_NAME
				}
			};
		} catch (error) {
			console.error('添加教练数据失败:', error);
			return {
				code: -1,
				msg: '添加教练数据失败: ' + error.message
			};
		}
	}

}

module.exports = TestController;