const AdminBiz = require('../../../../biz/admin_biz.js');
const pageHelper = require('../../../../helper/page_helper.js');
const dataHelper = require('../../../../helper/data_helper.js');
const timeHelper = require('../../../../helper/time_helper.js');
const cloudHelper = require('../../../../helper/cloud_helper.js');
const AdminMeetBiz = require('../../../../biz/admin_meet_biz.js');
const setting = require('../../../../setting/setting.js');


Page({

	/**
	 * 页面的初始数据
	 */
	data: {
		daysTimeOptions: AdminMeetBiz.getDaysTimeOptions(),

		multiDoDay: [], //当前选择

		hasDays: [], //超时有数据(simple)
		lastHasDays: [], //超时有数据(full)
		hasJoinDays: [], //未超时有预约

		coachList: [], //绑定该项目的教练列表

		days: [
			/*{
						day: '2021-12-11',
						dayDesc: '12月11日 (周五)', 
						times: [{ 
							mark: '',
							start: '10:15', //开始
							end: '23:59', // 结束
							limit: 50, //人数限制
							isLimit: false,
						}]
					}, {
						day: '2022-01-11',
						dayDesc: '1月11日 (周日)', 
						times: [{ 
							mark: '',
							start: '00:00', //开始
							end: '23:59', // 结束
							limit: 89, //人数限制
							isLimit: true
						}]
					}*/
		],

		curIdx: -1, // 当前操作的日子索引
		curTimesIdx: -1, // 当前操作的时段索引

		curTimeLimitModalShow: false,
		curTimeIsLimit: false, // 当前操作是否限制人数
		curTimeLimit: 50, // 当前时段人数限制

		curCoachPickerModalShow: false, // 教练选择模态框
		curCoachIndex: 0, // 当前选择的教练索引
		curCoachName: '', // 当前选择的教练名称

		saveTempModalShow: false,
		formTempName: '',

		cancelModalShow: false, //删除对话框 
		formReason: '', //取消理由 
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: async function (options) {
		if (!AdminBiz.isAdmin(this)) return;

		let parent = pageHelper.getPrevPage(2);
		if (parent) {
			let formDaysSet = parent.data.formDaysSet;
			let meetId = parent.data.id;

			let days = [];
			let lastHasDays = [];
			let hasJoinDays = [];
			let now = timeHelper.time('Y-M-D');

			for (let k in formDaysSet) { //已超时无法编辑, 有数据显示form
				if (formDaysSet[k].day < now)
					lastHasDays.push(formDaysSet[k]);
				else {
					// 为每个时段添加 picker 索引值
					let dayItem = formDaysSet[k];
					if (dayItem.times && dayItem.times.length > 0) {
						for (let i = 0; i < dayItem.times.length; i++) {
							dayItem.times[i].startValue = this._getTimeIndex(dayItem.times[i].start);
							dayItem.times[i].endValue = this._getTimeIndex(dayItem.times[i].end);
						}
					}
					days.push(dayItem);
					if (this._checkHasJoinCnt(formDaysSet[k].times))
						hasJoinDays.push(formDaysSet[k].day);
				}

			}
			this.setData({
				hasDays: dataHelper.getArrByKey(lastHasDays, 'day'),
				lastHasDays,
				hasJoinDays,
				days,
				meetId
			});
			this._syncCalData();

			// 加载该项目的教练列表
			if (meetId) {
				await this._loadCoachList(meetId);
			}
		}
	},

	_loadCoachList: async function (meetId) {
		try {
			let params = {
				projectId: meetId
			};
			let opts = {
				title: 'bar'
			};
			let res = await cloudHelper.callCloudData('admin/coach_list_by_project', params, opts);
			console.log('教练列表数据:', res);
			if (res && res.data) {
				let coachList = res.data || [];
				// 转换为选择器需要的格式
				let coachOptions = [];
				coachOptions.push({
					label: '不分配教练',
					value: ''
				});
				for (let i = 0; i < coachList.length; i++) {
					coachOptions.push({
						label: coachList[i].COACH_NAME || coachList[i].COACH_MOBILE,
						value: coachList[i].COACH_MINI_OPENID
					});
				}
				this.setData({
					coachList: coachList,
					coachOptions: coachOptions
				});
			}
		} catch (e) {
			console.error(e);
		}
	},

	_setHasJoinDays: function () {
		let days = this.data.days;
		let now = timeHelper.time('Y-M-D');
		let hasJoinDays = [];

		for (let k in days) {
			if (days[k].day < now)
				continue;
			else {
				if (this._checkHasJoinCnt(days[k].times))
					hasJoinDays.push(days[k].day);
			}
		}
		this.setData({
			hasJoinDays
		});
	},

	/**
	 * 生命周期函数--监听页面初次渲染完成
	 */
	onReady: function () {

	},

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow: function () {},

	/**
	 * 生命周期函数--监听页面隐藏
	 */
	onHide: function () {

	},

	/**
	 * 生命周期函数--监听页面卸载
	 */
	onUnload: function () {},

	model: function (e) {
		pageHelper.model(this, e);
	},

	// 判断含有预约的日期
	_checkHasJoinCnt: function (times) {
		if (!times) return false;
		for (let k in times) {
			if (times[k].stat.succCnt || times[k].stat.waitCheckCnt) return true;
		}
		return false;
	},

	_syncCalData: function (e) { // 同步日历选中 
		let days = this.data.days;
		let multiDoDay = dataHelper.getArrByKey(days, 'day');
		this.setData({
			multiDoDay,
		});
	},

	bindTimeAddTap: function (e) {
		let idx = pageHelper.dataset(e, 'idx');
		let days = this.data.days;

		if (days[idx].times.length >= 20) return pageHelper.showModal('最多可以添加20个时段');

		let newNode = AdminMeetBiz.getNewTimeNode(days[idx].day);
		// 为新时段添加 picker 索引值
		newNode.startValue = this._getTimeIndex(newNode.start);
		newNode.endValue = this._getTimeIndex(newNode.end);
		days[idx].times.push(newNode);

		this.setData({
			days
		});
	},

	bindCancelMeetJoinCmpt: async function (e) { //取消已有预约
		let curIdx = this.data.curIdx;
		let curTimesIdx = this.data.curTimesIdx;
		let days = this.data.days;

		try {
			let parent = pageHelper.getPrevPage(2);
			if (!parent) return;
			let params = {
				reason: this.data.formReason,
				meetId: parent.data.id,
				timeMark: days[curIdx].times[curTimesIdx].mark
			}
			let opt = {
				title: '预约记录取消中'
			}
			await cloudHelper.callCloudSumbit('admin/meet_cancel_time_join', params, opt).then(res => {
				let callback = () => {
					days[curIdx].times.splice(curTimesIdx, 1);
					this.setData({
						days,
						cancelModalShow: false,
						formReason: ''
					});
					this._setHasJoinDays();
				}
				pageHelper.showSuccToast('取消成功', 1500, callback);
			})
		} catch (err) {
			console.log(err);
		};
	},

	bindTimeDelTap: function (e) {
		let idx = pageHelper.dataset(e, 'idx');
		let timesIdx = pageHelper.dataset(e, 'timesidx');
		let days = this.data.days;
		let node = days[idx].times[timesIdx];

		if (node.stat.succCnt || node.stat.waitCheckCnt) {
			let callback = async () => {
				this.setData({
					formReason: '',
					curIdx: idx,
					curTimesIdx: timesIdx,
					cancelModalShow: true //显示对话框
				});
			};
			pageHelper.showConfirm('该时段已有「' + (node.stat.succCnt + node.stat.waitCheckCnt) + '人」预约/预约待审核，若选择删除则将取消所有预约，请仔细确认！ 若不想取消，可以选择停止该时段', callback);
		} else {
			let callback = () => {
				days[idx].times.splice(timesIdx, 1);
				this.setData({
					days
				});
			};
			pageHelper.showConfirm('是否要删除该时间段？', callback);
		}
	},

	bindTimeStatusSwitch: function (e) {
		let idx = pageHelper.dataset(e, 'idx');
		let timesIdx = pageHelper.dataset(e, 'timesidx');
		let days = this.data.days;
		let status = days[idx].times[timesIdx].status;

		if (status == 0) {
			days[idx].times[timesIdx].status = 1;
			this.setData({
				days
			});
		} else {
			let yes = () => {
				days[idx].times[timesIdx].status = 0;
				this.setData({
					days
				});
			};
			pageHelper.showConfirm('是否要停止该时间段的预约？停止后，已有预约记录仍将保留', yes);
		}

	},

	// 将时间字符串转换为 picker 索引值
	_getTimeIndex: function (timeStr) {
		let [hour, minute] = timeStr.split(':');
		let daysTimeOptions = this.data.daysTimeOptions;
		if (!daysTimeOptions || daysTimeOptions.length < 2) return [0, 0];
		
		let hourIndex = 0;
		let minuteIndex = 0;
		
		// 查找小时索引
		for (let i = 0; i < daysTimeOptions[0].length; i++) {
			if (daysTimeOptions[0][i].val == hour) {
				hourIndex = i;
				break;
			}
		}
		
		// 查找分钟索引
		for (let i = 0; i < daysTimeOptions[1].length; i++) {
			if (daysTimeOptions[1][i].val == minute) {
				minuteIndex = i;
				break;
			}
		}
		
		return [hourIndex, minuteIndex];
	},

	// 将 picker 索引值转换为时间字符串
	_getTimeFromIndex: function (indices) {
		let daysTimeOptions = this.data.daysTimeOptions;
		if (!daysTimeOptions || daysTimeOptions.length < 2) return '00:00';
		
		let hour = daysTimeOptions[0][indices[0]] ? daysTimeOptions[0][indices[0]].val : '00';
		let minute = daysTimeOptions[1][indices[1]] ? daysTimeOptions[1][indices[1]].val : '00';
		
		return hour + ':' + minute;
	},

	bindDaysTimeStartChange: function (e) {
		let indices = e.detail.value;
		let idx = pageHelper.dataset(e, 'idx');
		let timesIdx = pageHelper.dataset(e, 'timesidx');
		
		let start = this._getTimeFromIndex(indices);
		let days = this.data.days;
		
		let end = days[idx].times[timesIdx].end;
		if (start >= end) {
			pageHelper.showModal('开始时间不能大于等于结束时间');
			return;
		}
		
		days[idx].times[timesIdx].start = start;
		days[idx].times[timesIdx].startValue = indices;
		
		this.setData({
			days
		});
	},

	bindDaysTimeEndChange: function (e) {
		let indices = e.detail.value;
		let idx = pageHelper.dataset(e, 'idx');
		let timesIdx = pageHelper.dataset(e, 'timesidx');
		
		let end = this._getTimeFromIndex(indices);
		let days = this.data.days;
		
		let start = days[idx].times[timesIdx].start;
		if (start >= end) {
			pageHelper.showModal('开始时间不能大于等于结束时间');
			return;
		}
		
		days[idx].times[timesIdx].end = end;
		days[idx].times[timesIdx].endValue = indices;
		
		this.setData({
			days
		});
	},

	switchModel: function (e) {
		pageHelper.switchModel(this, e, 'bool');
	},

	bindSaveTempCmpt: async function (e) {
		try {
			let name = this.data.formTempName;
			if (name.length <= 0) return pageHelper.showNoneToast('请填写模板名称');
			if (name.length > 20) return pageHelper.showNoneToast('模板名称不能超过20个字哦');

			let days = this.data.days;
			let times = days[this.data.curIdx].times;
			if (times.length <= 0) return pageHelper.showNoneToast('至少需要包含一个时段');
			if (times.length > 20) return pageHelper.showNoneToast('时段不能超过20个');

			let temps = [];
			for (let k in times) {
				let node = {};
				node.start = times[k].start;
				node.end = times[k].end;
				node.isLimit = times[k].isLimit;
				node.limit = times[k].limit;
				temps.push(node);
			}
			let opt = {
				title: '模板保存中'
			}
			let params = {
				name,
				times: temps
			}
			await cloudHelper.callCloudSumbit('admin/temp_insert', params, opt).then(res => {
				pageHelper.showSuccToast('保存成功');
				this.setData({
					saveTempModalShow: false,
					formTempName: '',
				});
			})
		} catch (err) {
			console.log(err);
		};
	},

	bindTimeLimitSetCmpt: function (e) {
		let days = this.data.days;
		let idx = this.data.curIdx;
		let timesIdx = this.data.curTimesIdx;

		if (this.data.curTimesIdx == -1) {
			// 全天
			for (let k in days[idx].times) {
				days[idx].times[k].isLimit = this.data.curTimeIsLimit;
				days[idx].times[k].limit = this.data.curTimeLimit;
			}
		} else {

			// 某时间段
			let node = days[idx].times[timesIdx];
			node.isLimit = this.data.curTimeIsLimit;
			node.limit = this.data.curTimeLimit;
			days[idx].times[timesIdx] = node;
		}

		this.setData({
			days,
			curTimeLimitModalShow: false
		});
	},

	bindShowTimeLimitModalTap: function (e) {
		let curIdx = pageHelper.dataset(e, 'idx');
		let curTimesIdx = pageHelper.dataset(e, 'timesidx');

		let days = this.data.days;

		if (curTimesIdx == -1) {
			// 全天
			this.setData({
				curIdx,
				curTimesIdx: -1,
				curTimeIsLimit: false,
				curTimeLimit: 50,
				curTimeLimitModalShow: true
			});
		} else {
			// 时间段
			let node = days[curIdx].times[curTimesIdx];
			let curTimeIsLimit = node.isLimit;
			let curTimeLimit = node.limit;
			this.setData({
				curIdx,
				curTimesIdx,
				curTimeIsLimit,
				curTimeLimit,
				curTimeLimitModalShow: true
			});
		}
	},

	bindShowCoachPickerModalTap: function (e) {
		let curIdx = pageHelper.dataset(e, 'idx');
		let curTimesIdx = pageHelper.dataset(e, 'timesidx');

		let days = this.data.days;
		let node = days[curIdx].times[curTimesIdx];
		
		let curCoachId = node.coachId || '';
		let curCoachName = node.coachName || '';
		
		// 查找教练在选项中的索引
		let coachOptions = this.data.coachOptions || [];
		let curCoachIndex = 0;
		for (let i = 0; i < coachOptions.length; i++) {
			if (coachOptions[i].value == curCoachId) {
				curCoachIndex = i;
				break;
			}
		}

		this.setData({
			curIdx,
			curTimesIdx,
			curCoachId,
			curCoachName,
			curCoachIndex,
			curCoachPickerModalShow: true
		});
	},

	bindCoachChange: function (e) {
		let index = e.detail.value;
		let coachOptions = this.data.coachOptions || [];
		let selectedCoach = coachOptions[index] || {};
		
		this.setData({
			curCoachIndex: index,
			curCoachId: selectedCoach.value || '',
			curCoachName: selectedCoach.label || ''
		});
	},

	bindCoachPickerCmpt: function (e) {
		// 模态框确认按钮点击
		let coachId = this.data.curCoachId || '';
		let coachName = this.data.curCoachName || '';

		let curIdx = this.data.curIdx;
		let curTimesIdx = this.data.curTimesIdx;
		let days = this.data.days;

		if (curTimesIdx >= 0) {
			let node = days[curIdx].times[curTimesIdx];
			node.coachId = coachId;
			node.coachName = coachName;
			days[curIdx].times[curTimesIdx] = node;
		}

		this.setData({
			days,
			curCoachPickerModalShow: false
		});
	},

	_selectTemp: function (e) {
		let curIdx = pageHelper.dataset(e, 'idx');

		if (this._checkHasJoinCnt(this.data.days[curIdx].times)) {
			return pageHelper.showModal('该日已有用户预约/预约待审核，不能选用模板。若确定要选用模板，请先删除有预约的时段');
		}

		this.setData({
			curIdx
		});
		wx.navigateTo({
			url: '../temp/admin_temp_select',
		});
	},

	url: function (e) {
		pageHelper.url(e, this);
	},

	_saveTempModal: function (e) {
		let curIdx = pageHelper.dataset(e, 'idx');
		let days = this.data.days;
		if (days[curIdx].times.length <= 0) return pageHelper.showModal('该日期下没有设置时段，无法保存为模板，请先添加时段');
		this.setData({
			saveTempModalShow: true,
			curIdx
		});
	},

	_copyDaySetToAll: function (e) { //  复制到所有
		let curIdx = pageHelper.dataset(e, 'idx');
		let days = this.data.days;
		let day = days[curIdx].day;
		let temps = days[curIdx].times;

		let callback = () => {
			for (let k in days) {
				if (this._checkHasJoinCnt(days[k].times)) continue; //自己和有记录不复制

				let times = [];
				for (let j in temps) {
					let node = AdminMeetBiz.getNewTimeNode(days[k].day);
					node.start = temps[j].start;
					node.end = temps[j].end;
					node.limit = temps[j].limit;
					node.isLimit = temps[j].isLimit;
					// 添加 picker 索引值
					node.startValue = this._getTimeIndex(node.start);
					node.endValue = this._getTimeIndex(node.end);
					times.push(node);
				}
				days[k].times = times;
			}
			this.setData({
				days
			});
		}

		pageHelper.showConfirm('确认将「' + day + '」下的时段设置复制到其他日期下吗? (原有时段将被清除，如已有预约记录则该日的所有时段将不被修改)', callback);
	},

	bindDaySetTap: async function (e) {
		let itemList = ['选用模板配置', '保存为模板', '删除该日期', '复制到所有日期'];
		wx.showActionSheet({
			itemList,
			success: async res => {
				let idx = res.tapIndex;
				if (idx == 0) { // 选用模板配置
					this._selectTemp(e);
				}
				if (idx == 1) { // 保存为模板 
					this._saveTempModal(e);
				}
				if (idx == 2) { //  删除
					let curIdx = pageHelper.dataset(e, 'idx');
					if (this._checkHasJoinCnt(this.data.days[curIdx].times)) {
						return pageHelper.showModal('该日已有用户预约/预约待审核，不能直接删除。若确定要删除，请先删除有预约的时段')
					}
					let callback = () => {
						let days = this.data.days;
						days.splice(curIdx, 1);
						this.setData({
							days
						});
						this._syncCalData();
					}
					pageHelper.showConfirm('确认删除该日期吗?', callback);
				}

				if (idx == 3) { //复制到所有
					this._copyDaySetToAll(e);
				}
			},
			fail: function (res) {}
		})
	},

	bindTimeSetTap: async function (e) {
		let itemList = ['复制到所有日期', '选用模板配置', '保存为模板'];
		wx.showActionSheet({
			itemList,
			success: async res => {
				let idx = res.tapIndex;
				if (idx == 0) { // 复制到所有
					this._copyDaySetToAll(e);
				}
				if (idx == 1) { // 选用模板配置
					this._selectTemp(e);
				}
				if (idx == 2) { // 保存为模板 
					this._saveTempModal(e);
				}

			},
			fail: function (res) {}
		})
	},

	bindDataCalendarClickCmpt: function (e) {
		// 数据日历点击
		let clickDays = e.detail.days;
		if (!clickDays) return;
		let days = this.data.days;

		let retDays = [];
		for (let k in clickDays) {
			let dayExist = false;
			for (let j in days) {
				if (days[j].day == clickDays[k]) {
					// 节点存在
					retDays.push(days[j]);
					dayExist = true;
					break;
				};
			}

			// 节点不存在
			if (!dayExist) {
				let dayDesc = timeHelper.fmtDateCHN(clickDays[k]) + ' (' + timeHelper.week(clickDays[k]) + ')';
				let newNode = AdminMeetBiz.getNewTimeNode(clickDays[k]);
				// 添加 picker 索引值
				newNode.startValue = this._getTimeIndex(newNode.start);
				newNode.endValue = this._getTimeIndex(newNode.end);
				let times = [newNode];
				let node = {
					day: clickDays[k],
					dayDesc,
					times
				};
				retDays.push(node);
			}

		}

		this.setData({
			days: retDays
		});
	},

	onPageScroll: function (e) {
		if (e.scrollTop > 100) {
			this.setData({
				topShow: true
			});
		} else {
			this.setData({
				topShow: false
			});
		}
	},

	bindClearReasonTap: function (e) {
		this.setData({
			formReason: ''
		})
	},

	bindTopTap: function () {
		wx.pageScrollTo({
			scrollTop: 0
		})
	},

	bindSaveTap: function () {
		let parent = pageHelper.getPrevPage(2);
		if (!parent) {
			pageHelper.showNoneToast('前序页面不存在');
			return;
		}

		let days = this.data.days;
		let getDays = [];
		if (!setting.MEET_CAN_NULL_TIME) { // 是否允许无时段日期
			for (let k in days) {
				if (days[k].times.length > 0) getDays.push(days[k]);
			}
		} else
			getDays = days;


		let formDaysSet = this.data.lastHasDays.concat(getDays);
		parent.setData({
			formDaysSet
		});

		wx.navigateBack({
			delta: 0,
		});
	}

})