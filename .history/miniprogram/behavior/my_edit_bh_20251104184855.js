const pageHelper = require('../helper/page_helper.js');
const cloudHelper = require('../helper/cloud_helper.js');
const validate = require('../helper/validate.js');

module.exports = Behavior({

	/**
	 * 页面的初始数据
	 */
	data: {
		isLoad: false
	},

	methods: {
		/**
		 * 生命周期函数--监听页面加载
		 */
		onLoad: async function (options) {
			await this._loadDetail();
		},

		_loadDetail: async function (e) {

			let opts = {
				title: 'bar'
			}
			let user = await cloudHelper.callCloudData('passport/my_detail', {}, opts);
			if (!user) {
				this.setData({
					isLoad: true,
					user: null,
					formName: '',
					formMobile: '',
					formCity: '',
					formWork: '',
					formTrade: '',
					formGender: '',
					formRole: ''
				});
				wx.setNavigationBarTitle({
					title: '注册'
				});
				return;
			};

			this.setData({ 
				isLoad: true,
				user: user,
				formName: user.USER_NAME || user.COACH_NAME,
				formMobile: user.USER_MOBILE || user.COACH_MOBILE,
				formTrade: user.USER_TRADE || user.COACH_TRADE,
				formWork: user.USER_WORK || user.COACH_WORK,
				formCity: user.USER_CITY || user.COACH_CITY,
				formGender: user.USER_GENDER !== undefined ? user.USER_GENDER : (user.COACH_GENDER !== undefined ? user.COACH_GENDER : '')
			})
		},

		/**
		 * 生命周期函数--监听页面初次渲染完成
		 */
		onReady: function () {

		},

		/**
		 * 生命周期函数--监听页面显示
		 */
		onShow: function () {

		},

		/**
		 * 生命周期函数--监听页面隐藏
		 */
		onHide: function () {

		},

		/**
		 * 生命周期函数--监听页面卸载
		 */
		onUnload: function () {

		},

		/**
		 * 页面相关事件处理函数--监听用户下拉动作
		 */
		onPullDownRefresh: async function () {
			await this._loadDetail();
			wx.stopPullDownRefresh();
		},

		/**
		 * 页面上拉触底事件的处理函数
		 */
		onReachBottom: function () {

		},

		bindGetPhoneNumber: async function (e) {
			if (e.detail.errMsg == "getPhoneNumber:ok") {

				let cloudID = e.detail.cloudID;
				let params = {
					cloudID
				};
				let opt = {
					title: '手机验证中'
				};
				await cloudHelper.callCloudSumbit('passport/phone', params, opt).then(res => {
					let phone = res.data;
					if (!phone || phone.length < 11)
						wx.showToast({
							title: '手机号码获取失败，请重新绑定手机号码',
							icon: 'none',
							duration: 4000
						});
					else {
						let idx = pageHelper.dataset(e, 'idx');
						this._setForm(idx, phone);
					}
				});
			} else
				wx.showToast({
					title: '手机号码获取失败，请重新绑定手机号码',
					icon: 'none'
				});
		},
		bindGetPhoneNumber: async function (e) {
			if (e.detail.errMsg == "getPhoneNumber:ok") {

				let cloudID = e.detail.cloudID;
				let params = {
					cloudID
				};
				let opt = {
					title: '手机验证中'
				};
				await cloudHelper.callCloudSumbit('passport/phone', params, opt).then(res => {
					let phone = res.data;
					if (!phone || phone.length < 11)
						wx.showToast({
							title: '手机号码获取失败，请重新填写手机号码',
							icon: 'none',
							duration: 2000
						});
					else {
						this.setData({
							formMobile: phone
						});
					}
				});
			} else
				wx.showToast({
					title: '手机号码获取失败，请重新填写手机号码',
					icon: 'none'
				});
		},


		bindInputChange: function (e) {
			// 处理input输入事件，确保数据正确更新
			let field = e.currentTarget.dataset.field;
			let value = e.detail.value;
			console.log('bindInputChange 被调用:', { field, value });
			if (field) {
				this.setData({
					[field]: value
				}, () => {
					console.log('数据已更新:', { [field]: value, '当前this.data': this.data });
				});
			} else {
				console.warn('bindInputChange: field 为空', e);
			}
		},

		bindPickerSelect: function (e) {
			// 处理picker选择事件，确保数据正确更新
			let mark = e.currentTarget.dataset.mark;
			let val = e.detail;
			if (mark === 'gender') {
				this.setData({
					formGender: val
				});
			} else if (mark === 'role') {
				this.setData({
					formRole: val
				});
			}
		},

		bindSubmitTap: async function (e) {
			try {
				let data = this.data;
				// 调试：打印当前数据
				console.log('=== 提交前的完整数据 ===');
				console.log('this.data:', data);
				console.log('表单字段:', {
					formName: data.formName,
					formMobile: data.formMobile,
					formGender: data.formGender,
					formRole: data.formRole,
					formCity: data.formCity,
					formWork: data.formWork,
					formTrade: data.formTrade
				});
				
				let mobile = data.formMobile;
				if (!mobile || mobile.length != 11) {
					console.warn('手机号验证失败:', mobile);
					return pageHelper.showModal('请填写正确的手机号码');
				}

				let CHECK_FORM = {
					name: 'formName|must|string|min:1|max:20|name=姓名',
					mobile: 'formMobile|must|len:11|name=手机',
					city: 'formCity|string|max:100|name=所在城市',
					work: 'formWork|string|max:100|name=所在单位',
					trade: 'formTrade|string|max:100|name=行业领域',
				};
				
				// 如果是注册,添加性别和身份校验
				if (!this.data.user) {
					CHECK_FORM.gender = 'formGender|must|int|name=性别';
					CHECK_FORM.role = 'formRole|must|int|name=身份';
				}
				
				// 数据校验 
				let validatedData = validate.check(data, CHECK_FORM, this);
				console.log('validatedData:', validatedData);
				if (!validatedData) return;

				// 组装提交数据 - 使用 this.data 而不是 validatedData，因为 validatedData 的字段名是规则中的 key (如 name, mobile)
				// 而不是表单字段名 (如 formName, formMobile)
				let submitData = {
					formName: (this.data.formName && String(this.data.formName).trim()) || '',
					formMobile: (this.data.formMobile && String(this.data.formMobile).trim()) || '',
					formCity: (this.data.formCity && String(this.data.formCity).trim()) || '',
					formWork: (this.data.formWork && String(this.data.formWork).trim()) || '',
					formTrade: (this.data.formTrade && String(this.data.formTrade).trim()) || ''
				};
				
				// 如果是注册,添加性别和身份
				if (!this.data.user) {
					// 确保转换为数字类型
					submitData.formGender = this.data.formGender !== undefined && this.data.formGender !== '' ? Number(this.data.formGender) : this.data.formGender;
					submitData.formRole = this.data.formRole !== undefined && this.data.formRole !== '' ? Number(this.data.formRole) : this.data.formRole;
				} else {
					// 如果是编辑,添加性别和身份（如果存在）
					if (this.data.formGender !== undefined && this.data.formGender !== '') {
						submitData.formGender = Number(this.data.formGender);
					}
					if (this.data.formRole !== undefined && this.data.formRole !== '') {
						submitData.formRole = Number(this.data.formRole);
					}
				}

				// 调试：打印提交的数据
				console.log('提交的数据:', submitData);
				
				let opts = {
					title: '提交中'
				}
				await cloudHelper.callCloudSumbit('passport/edit_base', submitData, opts).then(res => {
					let callback = () => {
						wx.navigateBack();
					}
					pageHelper.showSuccToast('提交成功', 1500, callback);
				});
			} catch (err) {
				console.error(err);
			}
		}
	}
})