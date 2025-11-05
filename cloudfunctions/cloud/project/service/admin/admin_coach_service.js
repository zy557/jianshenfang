/**
 * Notes: 教练管理
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux@qq.com
 * Date: 2025-01-01 07:48:00 
 */

const BaseAdminService = require('./base_admin_service.js');

const util = require('../../../framework/utils/util.js');
const timeUtil = require('../../../framework/utils/time_util.js');

const CoachModel = require('../../model/coach_model.js');
const MeetModel = require('../../model/meet_model.js');

class AdminCoachService extends BaseAdminService {


	/** 获得某个教练信息 */
	async getCoach({
		coachId,
		fields = '*'
	}) {
		let where = {
			COACH_MINI_OPENID: coachId,
		}
		let coach = await CoachModel.getOne(where, fields);
		
		// 获取绑定的项目信息
		if (coach && coach.COACH_PROJECT_IDS && coach.COACH_PROJECT_IDS.length > 0) {
			let projectIds = coach.COACH_PROJECT_IDS;
			let projects = [];
			for (let i = 0; i < projectIds.length; i++) {
				let project = await MeetModel.getOne({_id: projectIds[i]}, 'MEET_TITLE,MEET_TYPE_ID,MEET_TYPE_NAME');
				if (project) {
					projects.push(project);
				}
			}
			coach.PROJECTS = projects;
		}
		
		return coach;
	}

	/** 取得教练分页列表 */
	async getCoachList({
		search, // 搜索条件
		sortType, // 搜索菜单
		sortVal, // 搜索菜单
		orderBy, // 排序
		whereEx, //附加查询条件 
		page,
		size,
		oldTotal = 0
	}) {

		// 初始化教练数据：如果教练列表为空，自动添加两条测试数据
		let coachCount = await CoachModel.count({});
		if (coachCount === 0) {
			await this.initCoaches();
		}

		orderBy = orderBy || {
			COACH_ADD_TIME: 'desc'
		};
		let fields = '*';


		let where = {};
		where.and = {
			_pid: this.getProjectId() //复杂的查询在此处标注PID
		};

		if (util.isDefined(search) && search) {
			where.or = [{
					COACH_NAME: ['like', search]
				},
				{
					COACH_MOBILE: ['like', search]
				},
			];

		} else if (sortType && util.isDefined(sortVal)) {
			// 搜索菜单
			switch (sortType) {
				case 'status':
					where.and.COACH_STATUS = Number(sortVal);
					break;

				case 'sort':
					// 排序
					if (sortVal == 'newdesc') { //最新
						orderBy = {
							'COACH_ADD_TIME': 'desc'
						};
					}
					if (sortVal == 'newasc') {
						orderBy = {
							'COACH_ADD_TIME': 'asc'
						};
					}
			}
		}
		let result = await CoachModel.getList(where, fields, orderBy, page, size, true, oldTotal, false);


		// 为导出增加一个参数condition
		result.condition = encodeURIComponent(JSON.stringify(where));

		return result;
	}


	/**删除教练 */
	async delCoach(coachId) {
		let where = {
			COACH_MINI_OPENID: coachId,
		}
		return await CoachModel.del(where)
	}

	/** 绑定项目 */
	async bindProjects(coachId, projectIds) {
		let where = {
			COACH_MINI_OPENID: coachId,
		}
		let data = {
			COACH_PROJECT_IDS: projectIds || []
		}
		await CoachModel.edit(where, data);
		return {
			coachId,
			projectIds
		}
	}

	/** 获取绑定某个项目的教练列表 */
	async getCoachesByProject(projectId) {
		let where = {
			COACH_PROJECT_IDS: ['in', [projectId]],
			COACH_STATUS: 1
		}
		let fields = 'COACH_MINI_OPENID,COACH_NAME,COACH_MOBILE,COACH_GENDER';
		let coaches = await CoachModel.getList(where, fields, {}, 1, 1000, false);
		return coaches.list || [];
	}

	/** 初始化教练数据 */
	async initCoaches() {
		console.log('### 初始化教练数据...');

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

		await CoachModel.insert(coach1);
		await CoachModel.insert(coach2);
		
		console.log('教练数据初始化完成');
	}

}

module.exports = AdminCoachService;

