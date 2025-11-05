/**
 * Notes: 教练实体
 * Ver : CCMiniCloud Framework 2.0.1 ALL RIGHTS RESERVED BY cclinux@qq.com
 * Date: 2025-01-01 10:20:00 
 */

const BaseModel = require('./base_model.js');
class CoachModel extends BaseModel {}

// 集合名
CoachModel.CL = "ax_coach";

CoachModel.DB_STRUCTURE = {
	_pid: 'string|true',
	COACH_ID: 'string|true',

	COACH_MINI_OPENID: 'string|true|comment=小程序openid',
	COACH_STATUS: 'int|true|default=1|comment=状态 0=待审核,1=正常',

	COACH_NAME: 'string|false|comment=教练姓名',
	COACH_MOBILE: 'string|false|comment=联系电话',
	COACH_GENDER: 'int|false|comment=性别 0=女,1=男',

	COACH_WORK: 'string|false|comment=所在单位',
	COACH_CITY: 'string|false|comment=所在城市',
	COACH_TRADE: 'string|false|comment=职业领域',

	COACH_DESC: 'array|true|default=[]|comment=详细介绍',
	/* img=cloudID, text=文本
	[{type:'text/img',val:''}]
	*/

	COACH_PROJECT_IDS: 'array|true|default=[]|comment=绑定的项目ID列表',

	COACH_LOGIN_CNT: 'int|true|default=0|comment=登陆次数',
	COACH_LOGIN_TIME: 'int|false|comment=最近登录时间',

	COACH_ADD_TIME: 'int|true',
	COACH_ADD_IP: 'string|false',

	COACH_EDIT_TIME: 'int|true',
	COACH_EDIT_IP: 'string|false',
}

// 字段前缀
CoachModel.FIELD_PREFIX = "COACH_";

/**
 * 状态 0=待审核,1=正常 
 */
CoachModel.STATUS = {
	UNUSE: 0,
	COMM: 1
};

CoachModel.STATUS_DESC = {
	UNUSE: '待审核',
	COMM: '正常'
};

module.exports = CoachModel;

