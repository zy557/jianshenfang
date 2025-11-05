/**
 * Notes: 教练控制模块
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux@qq.com
 * Date: 2025-01-01 10:20:00 
 */

const BaseAdminController = require('./base_admin_controller.js');

const CoachModel = require('../../model/coach_model.js');
const LogModel = require('../../model/log_model.js');
const AdminCoachService = require('../../service/admin/admin_coach_service.js');
const timeUtil = require('../../../framework/utils/time_util.js');

class AdminCoachController extends BaseAdminController { 


	/** 教练信息 */
	async getCoachDetail() {
		await this.isAdmin();

		// 数据校验
		let rules = {
			id: 'required|id',
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AdminCoachService();
		let coach = await service.getCoach({
			coachId: input.id
		});

		if (coach) {
			// 显示转换  
			coach.COACH_ADD_TIME = timeUtil.timestamp2Time(coach.COACH_ADD_TIME);
			coach.COACH_LOGIN_TIME = coach.COACH_LOGIN_TIME ? timeUtil.timestamp2Time(coach.COACH_LOGIN_TIME) : '未登录';
		}

		return coach;
	}


	/** 教练列表 */
	async getCoachList() {
		await this.isAdmin();

		// 数据校验
		let rules = {
			search: 'string|min:1|max:30|name=搜索条件',
			sortType: 'string|name=搜索类型',
			sortVal: 'name=搜索类型值',
			orderBy: 'object|name=排序',
			whereEx: 'object|name=附加查询条件',
			page: 'required|int|default=1',
			size: 'int',
			isTotal: 'bool',
			oldTotal: 'int',
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AdminCoachService();
		let result = await service.getCoachList(input);

		// 数据格式化
		let list = result.list;
		for (let k in list) {
			list[k].COACH_STATUS_DESC = CoachModel.getDesc('STATUS', list[k].COACH_STATUS);
			list[k].COACH_ADD_TIME = timeUtil.timestamp2Time(list[k].COACH_ADD_TIME);
			list[k].COACH_LOGIN_TIME = list[k].COACH_LOGIN_TIME ? timeUtil.timestamp2Time(list[k].COACH_LOGIN_TIME) : '未登录';

		}
		result.list = list;
		return result;
	} 

	/** 删除教练 */
	async delCoach() {
		await this.isAdmin();

		// 数据校验
		let rules = {
			id: 'required|id',
		};

		// 取得数据
		let input = this.validateData(rules);

		let name = await this.getNameBeforeLog('coach', input.id);

		let service = new AdminCoachService();
		await service.delCoach(input.id);

		this.log('删除了教练「' + name + '」', LogModel.TYPE.USER);

	}

	/** 绑定项目 */
	async bindProjects() {
		await this.isAdmin();

		// 数据校验
		let rules = {
			id: 'required|id',
			projectIds: 'array|name=项目ID列表',
		};

		// 取得数据
		let input = this.validateData(rules);

		let name = await this.getNameBeforeLog('coach', input.id);

		let service = new AdminCoachService();
		await service.bindProjects(input.id, input.projectIds);

		this.log('为教练「' + name + '」绑定了项目', LogModel.TYPE.USER);

		return {
			result: 'ok'
		};
	}

	/** 获取绑定某个项目的教练列表 */
	async getCoachesByProject() {
		await this.isAdmin();

		// 数据校验
		let rules = {
			projectId: 'required|id|name=项目ID',
		};

		// 取得数据
		let input = this.validateData(rules);

		let service = new AdminCoachService();
		let coaches = await service.getCoachesByProject(input.projectId);

		return coaches;
	}
}

module.exports = AdminCoachController;

