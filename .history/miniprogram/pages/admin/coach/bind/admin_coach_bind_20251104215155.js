const AdminBiz = require('../../../../biz/admin_biz.js');
const pageHelper = require('../../../../helper/page_helper.js');
const cloudHelper = require('../../../../helper/cloud_helper.js');

Page({

	/**
	 * 页面的初始数据
	 */
	data: {
		id: '',
		coachName: '',
		projectList: [],
		selectedProjectIds: []
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad: async function (options) {
		if (!AdminBiz.isAdmin(this)) return;

		let id = options.id;
		if (!id) {
			pageHelper.showModal('参数错误');
			setTimeout(() => {
				wx.navigateBack();
			}, 1500);
			return;
		}

		this.setData({
			id
		});

		await this._loadCoachDetail();
		await this._loadProjectList();
	},

	_loadCoachDetail: async function () {
		try {
			let params = {
				id: this.data.id
			};
			let opts = {
				title: '加载中'
			};
			let res = await cloudHelper.callCloudData('admin/coach_detail', params, opts);
			if (res && res.data) {
				let coach = res.data;
				// 确保 selectedProjectIds 是字符串数组
				let selectedIds = (coach.COACH_PROJECT_IDS || []).map(id => String(id));
				this.setData({
					coachName: coach.COACH_NAME || '教练',
					selectedProjectIds: selectedIds
				});
			}
		} catch (e) {
			console.error(e);
		}
	},

	_loadProjectList: async function () {
		try {
			let params = {
				page: 1,
				size: 1000,
				sortType: 'typeId',
				sortVal: '2' // 2=项目预约
			};
			let opts = {
				title: '加载中'
			};
			let res = await cloudHelper.callCloudData('admin/meet_list', params, opts);
			console.log('项目列表数据:', res);
			if (res && res.list) {
				// 确保项目ID是字符串格式
				let projectList = res.list.map(item => {
					return {
						...item,
						_id: String(item._id)
					};
				});
				this.setData({
					projectList: projectList
				});
			} else {
				console.log('没有项目数据');
				this.setData({
					projectList: []
				});
			}
		} catch (e) {
			console.error('加载项目列表失败:', e);
		}
	},

	bindItemTap: function (e) {
		// 阻止事件冒泡，让 checkbox-group 的 change 事件正常触发
		e.stopPropagation();
	},

	bindProjectChange: function (e) {
		console.log('checkbox-group change:', e.detail.value);
		// checkbox-group 的 change 事件返回的是当前所有选中的 checkbox 的 value 数组
		let newSelectedIds = (e.detail.value || []).map(id => String(id));
		console.log('新选中的项目:', newSelectedIds);
		
		// 使用 setTimeout 确保在下一个事件循环中更新，避免与 checkbox 内部状态冲突
		setTimeout(() => {
			this.setData({
				selectedProjectIds: newSelectedIds
			}, () => {
				console.log('设置完成，当前选中的项目:', this.data.selectedProjectIds);
			});
		}, 0);
	},

	bindSubmitTap: async function () {
		if (!AdminBiz.isAdmin(this)) return;

		try {
			let params = {
				id: this.data.id,
				projectIds: this.data.selectedProjectIds || []
			};
			let opts = {
				title: '保存中'
			};
			await cloudHelper.callCloudSumbit('admin/coach_bind_projects', params, opts).then(res => {
				pageHelper.showSuccToast('保存成功', 1500, () => {
					wx.navigateBack();
				});
			});
		} catch (e) {
			console.error(e);
		}
	},

	url: function (e) {
		pageHelper.url(e, this);
	}

})
