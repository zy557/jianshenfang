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
				// 如果项目列表已加载，需要更新选中状态
				if (this.data.projectList && this.data.projectList.length > 0) {
					let projectList = this.data.projectList.map(item => {
						return {
							...item,
							isSelected: selectedIds.indexOf(item._id) > -1
						};
					});
					this.setData({
						projectList: projectList
					});
				}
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
				// 确保项目ID是字符串格式，并添加选中状态
				let selectedIds = this.data.selectedProjectIds || [];
				let projectList = res.list.map(item => {
					let itemId = String(item._id);
					return {
						...item,
						_id: itemId,
						isSelected: selectedIds.indexOf(itemId) > -1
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

	bindProjectTap: function (e) {
		console.log('点击事件触发:', e);
		// 直接从事件对象获取数据
		let projectId = e.currentTarget ? e.currentTarget.dataset.id : (e.target ? e.target.dataset.id : null);
		console.log('获取到的项目ID:', projectId);
		console.log('当前选中的项目列表:', this.data.selectedProjectIds);
		console.log('项目列表:', this.data.projectList.map(item => item._id));
		
		if (!projectId) {
			console.log('项目ID为空，无法处理');
			return;
		}
		
		projectId = String(projectId);
		// 创建新数组，避免直接修改原数组
		let selectedProjectIds = [...(this.data.selectedProjectIds || [])];
		
		let index = selectedProjectIds.indexOf(projectId);
		if (index > -1) {
			// 取消选择
			selectedProjectIds.splice(index, 1);
			console.log('取消选择项目:', projectId);
		} else {
			// 选择
			selectedProjectIds.push(projectId);
			console.log('选择项目:', projectId);
		}
		
		// 更新项目列表中的选中状态
		let projectList = this.data.projectList.map(item => {
			return {
				...item,
				isSelected: selectedProjectIds.indexOf(item._id) > -1
			};
		});
		
		console.log('更新后的选中列表:', selectedProjectIds);
		this.setData({
			selectedProjectIds: selectedProjectIds,
			projectList: projectList
		}, () => {
			console.log('setData完成，当前选中的项目:', this.data.selectedProjectIds);
		});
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
