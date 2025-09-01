class Calendar {
    constructor() {
        this.currentDate = new Date();
        this.today = new Date();
        this.monthNames = [
            '1月', '2月', '3月', '4月', '5月', '6月',
            '7月', '8月', '9月', '10月', '11月', '12月'
        ];
        this.dayNames = ['日', '月', '火', '水', '木', '金', '土'];
        this.schedules = {};
        this.viewMode = 'month';
        this.showHolidays = false;
        this.columnWidths = [120, 150, 150, 150, 150, 150];
        this.holidays = {};
        this.notifications = [];
        this.familyId = null;
        this.database = null;
        this.isConnected = false;
        
        this.initFirebase();
        this.loadSchedules();
        this.loadFamilyNames();
        this.loadColumnWidths();
        this.loadHolidays();
        this.requestNotificationPermission();
        this.init();
    }
    
    init() {
        this.monthYearElement = document.getElementById('monthYear');
        this.calendarDaysElement = document.getElementById('calendar-days');
        this.prevBtn = document.getElementById('prevBtn');
        this.nextBtn = document.getElementById('nextBtn');
        this.todayBtn = document.getElementById('todayBtn');
        
        this.modal = document.getElementById('editModal');
        this.modalTitle = document.getElementById('modalTitle');
        this.existingSchedules = document.getElementById('existingSchedules');
        this.scheduleText = document.getElementById('scheduleText');
        this.startTime = document.getElementById('startTime');
        this.endTime = document.getElementById('endTime');
        this.eventColor = document.getElementById('eventColor');
        this.repeatType = document.getElementById('repeatType');
        this.startDate = document.getElementById('startDate');
        this.endDate = document.getElementById('endDate');
        this.periodGroup = document.getElementById('periodGroup');
        this.enableNotification = document.getElementById('enableNotification');
        this.notificationTime = document.getElementById('notificationTime');
        this.saveBtn = document.getElementById('saveBtn');
        this.cancelBtn = document.getElementById('cancelBtn');
        this.deleteBtn = document.getElementById('deleteBtn');
        this.closeBtn = document.querySelector('.close');
        
        this.monthViewBtn = document.getElementById('monthView');
        this.weekViewBtn = document.getElementById('weekView');
        this.yearViewBtn = document.getElementById('yearView');
        this.exportBtn = document.getElementById('exportBtn');
        this.importBtn = document.getElementById('importBtn');
        this.importFile = document.getElementById('importFile');
        this.holidayBtn = document.getElementById('holidayBtn');
        this.notificationBtn = document.getElementById('notificationBtn');
        this.alignColumnsBtn = document.getElementById('alignColumnsBtn');
        this.familyIdInput = document.getElementById('familyId');
        this.connectBtn = document.getElementById('connectBtn');
        this.connectionStatus = document.getElementById('connectionStatus');
        
        this.currentEditKey = null;
        
        this.prevBtn.addEventListener('click', () => this.navigate(-1));
        this.nextBtn.addEventListener('click', () => this.navigate(1));
        this.todayBtn.addEventListener('click', () => this.goToToday());
        
        this.setupModal();
        this.setupRepeatTypeChange();
        this.setupViewControls();
        this.setupToolbar();
        this.setupFirebaseConnection();
        this.setupColumnResize();
        this.updateMemberHeaders();
        this.updateGridColumns();
        this.render();
        this.startNotificationCheck();
    }
    
    render() {
        this.renderHeader();
        this.renderDays();
    }
    
    renderHeader() {
        const year = this.currentDate.getFullYear();
        const month = this.monthNames[this.currentDate.getMonth()];
        
        if (this.viewMode === 'month') {
            this.monthYearElement.textContent = `${year}年 ${month}`;
        } else if (this.viewMode === 'week') {
            const weekStart = new Date(this.currentDate);
            weekStart.setDate(this.currentDate.getDate() - this.currentDate.getDay());
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekStart.getDate() + 6);
            this.monthYearElement.textContent = `${weekStart.getMonth() + 1}/${weekStart.getDate()} - ${weekEnd.getMonth() + 1}/${weekEnd.getDate()}`;
        } else if (this.viewMode === 'year') {
            this.monthYearElement.textContent = `${year}年`;
        }
    }
    
    renderDays() {
        this.calendarDaysElement.innerHTML = '';
        
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        
        for (let day = 1; day <= daysInMonth; day++) {
            const date = new Date(year, month, day);
            const dateKey = this.getDateKey(date);
            
            // 日付セル
            const dateCell = document.createElement('div');
            dateCell.className = 'date-cell';
            const dayOfWeekNum = date.getDay();
            const dayOfWeekName = this.dayNames[dayOfWeekNum];
            
            const holidayKey = `${year}-${month}-${day}`;
            const holidayName = this.holidays[holidayKey];
            
            // 日付と曜日を表示
            let dateText = `${day}日 (${dayOfWeekName})`;
            
            // 祝日名を日付の下に表示
            if (this.showHolidays && holidayName) {
                dateText += `\n${holidayName}`;
            }
            
            dateCell.textContent = dateText;
            
            if (this.isSameDay(date, this.today)) {
                dateCell.classList.add('today');
            }
            
            // 日付セルにも土日の色分けを適用
            if (this.showHolidays && holidayName) {
                dateCell.classList.add('holiday');
                dateCell.title = holidayName;
            } else if (dayOfWeekNum === 0) {
                dateCell.classList.add('sunday');
            } else if (dayOfWeekNum === 6) {
                dateCell.classList.add('saturday');
            }
            
            this.calendarDaysElement.appendChild(dateCell);
            
            // 同じ行に5人分の予定セルを横並びで配置
            for (let member = 1; member <= 5; member++) {
                const scheduleCell = document.createElement('div');
                scheduleCell.className = 'schedule-cell';
                
                // 祝日・土日チェック
                if (this.showHolidays && this.holidays[holidayKey]) {
                    scheduleCell.classList.add('holiday');
                    scheduleCell.title = this.holidays[holidayKey];
                } else if (dayOfWeekNum === 0) { // 日曜日
                    scheduleCell.classList.add('sunday');
                } else if (dayOfWeekNum === 6) { // 土曜日
                    scheduleCell.classList.add('saturday');
                }
                
                const scheduleDisplay = document.createElement('div');
                scheduleDisplay.className = 'schedule-display';
                
                const scheduleKey = `${dateKey}-${member}`;
                const schedules = this.schedules[scheduleKey];
                
                if (schedules) {
                    if (Array.isArray(schedules)) {
                        // 複数予定の表示
                        schedules.forEach((schedule, index) => {
                            this.renderScheduleItem(schedule, scheduleDisplay);
                        });
                    } else if (typeof schedules === 'object') {
                        // 単一予定
                        this.renderScheduleItem(schedules, scheduleDisplay);
                    } else {
                        scheduleDisplay.textContent = schedules;
                    }
                } else {
                    scheduleDisplay.textContent = '';
                }
                
                scheduleCell.addEventListener('click', () => {
                    this.openEditModal(scheduleKey, day, member);
                });
                
                scheduleCell.appendChild(scheduleDisplay);
                this.calendarDaysElement.appendChild(scheduleCell);
            }
        }
    }
    
    updateMemberHeaders() {
        const headers = document.querySelectorAll('.member-header');
        const inputs = document.querySelectorAll('.family-names input');
        
        inputs.forEach((input, index) => {
            // 既存のリスナーを削除
            input.removeEventListener('input', this.handleFamilyNameChange);
            
            // 新しいリスナーを追加
            const handler = () => {
                if (headers[index]) {
                    headers[index].textContent = input.value || `家族${index + 1}`;
                }
                // デバウンスで保存を制限
                clearTimeout(this.saveTimeout);
                this.saveTimeout = setTimeout(() => {
                    this.saveFamilyNames();
                }, 500);
            };
            
            input.addEventListener('input', handler);
            
            if (headers[index]) {
                headers[index].textContent = input.value || `家族${index + 1}`;
            }
        });
    }
    
    getDateKey(date) {
        return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    }
    
    saveSchedules() {
        localStorage.setItem('familySchedules', JSON.stringify(this.schedules));
        this.saveToFirebase();
    }
    
    loadSchedules() {
        const saved = localStorage.getItem('familySchedules');
        if (saved) {
            this.schedules = JSON.parse(saved);
        }
    }
    
    saveFamilyNames() {
        // Firebaseからの更新中は保存しない
        if (this.isUpdatingFromFirebase) return;
        
        const familyNames = Array.from({length: 5}, (_, i) => 
            document.getElementById(`member${i+1}`).value
        );
        localStorage.setItem('familyNames', JSON.stringify(familyNames));
        this.saveToFirebase();
    }
    
    loadFamilyNames() {
        const saved = localStorage.getItem('familyNames');
        if (saved) {
            const familyNames = JSON.parse(saved);
            familyNames.forEach((name, i) => {
                const input = document.getElementById(`member${i+1}`);
                if (input && name) {
                    input.value = name;
                }
            });
        }
    }
    
    saveColumnWidths() {
        localStorage.setItem('columnWidths', JSON.stringify(this.columnWidths));
        this.saveToFirebase();
    }
    
    loadColumnWidths() {
        const saved = localStorage.getItem('columnWidths');
        if (saved) {
            this.columnWidths = JSON.parse(saved);
        }
    }
    
    alignColumns() {
        // 家族列（5列）の幅を等しくする
        const totalWidth = window.innerWidth - this.columnWidths[0] - 100; // 日付列とマージンを除く
        const familyColumnWidth = Math.floor(totalWidth / 5);
        
        for (let i = 1; i < this.columnWidths.length; i++) {
            this.columnWidths[i] = Math.max(100, familyColumnWidth); // 最小100px
        }
        
        this.updateGridColumns();
        this.saveColumnWidths();
    }
    
    goToToday() {
        this.currentDate = new Date();
        this.render();
    }
    
    setupModal() {
        this.saveBtn.addEventListener('click', () => this.saveSchedule());
        this.cancelBtn.addEventListener('click', () => this.closeModal());
        this.deleteBtn.addEventListener('click', () => this.deleteSchedule());
        this.closeBtn.addEventListener('click', () => this.closeModal());
        
        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });
    }
    
    setupRepeatTypeChange() {
        this.repeatType.addEventListener('change', () => {
            if (this.repeatType.value === 'period') {
                this.periodGroup.style.display = 'block';
            } else {
                this.periodGroup.style.display = 'none';
            }
        });
    }
    
    deleteSchedule() {
        if (this.currentEditKey && confirm('この日の全予定を削除しますか？')) {
            delete this.schedules[this.currentEditKey];
            this.saveSchedules();
            this.render();
            this.closeModal();
        }
    }
    
    openEditModal(scheduleKey, day, member) {
        this.currentEditKey = scheduleKey;
        this.editingScheduleIndex = null;
        const memberName = document.getElementById(`member${member}`).value || `家族${member}`;
        const dayOfWeek = this.dayNames[new Date(this.currentDate.getFullYear(), this.currentDate.getMonth(), day).getDay()];
        
        this.modalTitle.textContent = `${day}日 (${dayOfWeek}) - ${memberName}の予定`;
        
        // 既存の予定を表示
        this.displayExistingSchedules(scheduleKey);
        
        // 新しい予定を追加するモードでリセット
        this.resetScheduleForm();
        
        this.modal.style.display = 'block';
        this.scheduleText.focus();
    }
    
    resetScheduleForm() {
        this.scheduleText.value = '';
        this.startTime.value = '';
        this.endTime.value = '';
        this.eventColor.value = '#4a90e2';
        this.repeatType.value = 'none';
        this.startDate.value = '';
        this.endDate.value = '';
        this.periodGroup.style.display = 'none';
        this.enableNotification.checked = false;
        this.notificationTime.value = '0';
        this.editingScheduleIndex = null;
    }
    
    saveSchedule() {
        if (this.currentEditKey && this.scheduleText.value.trim()) {
            const scheduleData = {
                text: this.scheduleText.value,
                startTime: this.startTime.value,
                endTime: this.endTime.value,
                color: this.eventColor.value,
                repeat: this.repeatType.value,
                startDate: this.startDate.value,
                endDate: this.endDate.value,
                notification: this.enableNotification.checked,
                notificationTime: parseInt(this.notificationTime.value)
            };
            
            // 期間指定の場合は特別処理
            if (scheduleData.repeat === 'period') {
                const parts = this.currentEditKey.split('-');
                const member = parseInt(parts[parts.length - 1]);
                
                // 編集モードの場合、既存の期間予定を削除
                if (this.editingScheduleIndex !== null) {
                    const existingSchedule = this.schedules[this.currentEditKey];
                    let oldScheduleData;
                    
                    if (Array.isArray(existingSchedule)) {
                        oldScheduleData = existingSchedule[this.editingScheduleIndex];
                    } else {
                        oldScheduleData = existingSchedule;
                    }
                    
                    if (oldScheduleData && oldScheduleData.repeat === 'period') {
                        this.deletePeriodEvents(oldScheduleData);
                    }
                }
                
                console.log('currentEditKey:', this.currentEditKey, 'parts:', parts, 'member:', member);
                this.createPeriodEvents(member, scheduleData);
            } else {
                // 通常の予定保存
                if (this.editingScheduleIndex !== null) {
                    // 既存予定の編集
                    const existingSchedule = this.schedules[this.currentEditKey];
                    if (Array.isArray(existingSchedule)) {
                        existingSchedule[this.editingScheduleIndex] = scheduleData;
                    } else {
                        this.schedules[this.currentEditKey] = scheduleData;
                    }
                } else {
                    // 新規予定の追加
                    const existingSchedule = this.schedules[this.currentEditKey];
                    if (existingSchedule) {
                        if (Array.isArray(existingSchedule)) {
                            existingSchedule.push(scheduleData);
                        } else {
                            this.schedules[this.currentEditKey] = [existingSchedule, scheduleData];
                        }
                    } else {
                        this.schedules[this.currentEditKey] = scheduleData;
                    }
                }
                
                // 繰り返し予定の処理
                if (scheduleData.repeat !== 'none') {
                    this.createRepeatingEvents(this.currentEditKey, scheduleData);
                }
            }
            
            this.saveSchedules();
            this.render();
        }
        this.closeModal();
    }
    
    createRepeatingEvents(originalKey, scheduleData) {
        const [dateKey, member] = originalKey.split('-');
        const [year, month, day] = dateKey.split('-').map(Number);
        const startDate = new Date(year, month, day);
        
        for (let i = 1; i <= 12; i++) { // 1年分作成
            let nextDate = new Date(startDate);
            
            if (scheduleData.repeat === 'daily') {
                nextDate.setDate(startDate.getDate() + i);
            } else if (scheduleData.repeat === 'weekly') {
                nextDate.setDate(startDate.getDate() + (i * 7));
            } else if (scheduleData.repeat === 'monthly') {
                nextDate.setMonth(startDate.getMonth() + i);
            }
            
            const nextKey = `${this.getDateKey(nextDate)}-${member}`;
            this.schedules[nextKey] = {...scheduleData};
        }
    }
    
    createPeriodEvents(member, scheduleData) {
        if (!scheduleData.startDate || !scheduleData.endDate) {
            console.log('期間指定の日付が不正です');
            return;
        }
        
        // メンバー番号を正しく制限
        if (member < 1 || member > 5) {
            console.log('無効なメンバー番号:', member);
            return;
        }
        
        console.log('期間予定作成開始:', scheduleData.startDate, '-', scheduleData.endDate, 'member:', member);
        
        const startDate = new Date(scheduleData.startDate);
        const endDate = new Date(scheduleData.endDate);
        
        const currentDate = new Date(startDate);
        let dayCount = 0;
        
        while (currentDate <= endDate && dayCount < 100) {
            // getDateKeyを使用して正しいキーを生成
            const dateKey = this.getDateKey(currentDate);
            const scheduleKey = `${dateKey}-${member}`;
            
            console.log('作成中:', scheduleKey, '日付:', currentDate.toDateString());
            console.log('getDateKey結果:', dateKey);
            
            let eventData = {
                text: scheduleData.text,
                startTime: scheduleData.startTime,
                endTime: scheduleData.endTime,
                color: scheduleData.color,
                repeat: 'period',
                startDate: scheduleData.startDate,
                endDate: scheduleData.endDate,
                notification: scheduleData.notification,
                notificationTime: scheduleData.notificationTime
            };
            
            const isStart = currentDate.getTime() === startDate.getTime();
            const isEnd = currentDate.getTime() === endDate.getTime();
            
            if (isStart && isEnd) {
                eventData.periodType = 'single';
            } else if (isStart) {
                eventData.periodType = 'start';
            } else if (isEnd) {
                eventData.periodType = 'end';
            } else {
                eventData.periodType = 'middle';
            }
            
            // 既存の予定と結合
            const existingSchedule = this.schedules[scheduleKey];
            if (existingSchedule) {
                if (Array.isArray(existingSchedule)) {
                    existingSchedule.push(eventData);
                } else {
                    this.schedules[scheduleKey] = [existingSchedule, eventData];
                }
            } else {
                this.schedules[scheduleKey] = eventData;
            }
            console.log('保存完了:', scheduleKey, eventData.periodType);
            
            currentDate.setDate(currentDate.getDate() + 1);
            dayCount++;
        }
        
        console.log('期間予定作成完了:', dayCount, '日間');
        console.log('現在のschedules:', this.schedules);
    }
    
    closeModal() {
        this.modal.style.display = 'none';
        this.currentEditKey = null;
        this.editingScheduleIndex = null;
        this.existingSchedules.innerHTML = '';
        this.resetScheduleForm();
    }
    
    renderScheduleItem(schedule, container) {
        // 全ての期間予定（開始、中間、終了）で予定名を表示
        const scheduleItem = document.createElement('div');
        scheduleItem.className = 'schedule-item';
        
        if (schedule.periodType === 'start') {
            scheduleItem.classList.add('period-start');
        } else if (schedule.periodType === 'end') {
            scheduleItem.classList.add('period-end');
        } else if (schedule.periodType === 'middle') {
            scheduleItem.classList.add('period-middle');
        }
        
        let displayText = schedule.text || '';
        if (schedule.startTime) {
            displayText = `${schedule.startTime} ${displayText}`;
            scheduleItem.style.borderLeft = `3px solid ${schedule.color || '#4a90e2'}`;
        }
        if (schedule.color) {
            scheduleItem.style.backgroundColor = schedule.color + '20';
        }
        scheduleItem.textContent = displayText;
        container.appendChild(scheduleItem);
    }
    
    displayExistingSchedules(scheduleKey) {
        this.existingSchedules.innerHTML = '';
        const schedules = this.schedules[scheduleKey];
        
        if (!schedules) return;
        
        const scheduleList = Array.isArray(schedules) ? schedules : [schedules];
        
        scheduleList.forEach((schedule, index) => {
            const scheduleItem = document.createElement('div');
            scheduleItem.className = 'schedule-item-edit';
            scheduleItem.style.borderLeftColor = schedule.color || '#4a90e2';
            
            const scheduleInfo = document.createElement('div');
            scheduleInfo.className = 'schedule-info';
            let displayText = schedule.text || '';
            if (schedule.startTime) {
                displayText = `${schedule.startTime} ${displayText}`;
            }
            scheduleInfo.textContent = displayText;
            
            const buttonGroup = document.createElement('div');
            buttonGroup.style.display = 'flex';
            buttonGroup.style.gap = '5px';
            
            const editBtn = document.createElement('button');
            editBtn.className = 'edit-item-btn';
            editBtn.textContent = '編集';
            editBtn.addEventListener('click', () => {
                this.editIndividualSchedule(scheduleKey, index);
            });
            
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'delete-item-btn';
            deleteBtn.textContent = '削除';
            deleteBtn.addEventListener('click', () => {
                this.deleteIndividualSchedule(scheduleKey, index);
            });
            
            buttonGroup.appendChild(editBtn);
            buttonGroup.appendChild(deleteBtn);
            
            scheduleItem.appendChild(scheduleInfo);
            scheduleItem.appendChild(buttonGroup);
            this.existingSchedules.appendChild(scheduleItem);
        });
    }
    
    editIndividualSchedule(scheduleKey, index) {
        const schedules = this.schedules[scheduleKey];
        const schedule = Array.isArray(schedules) ? schedules[index] : schedules;
        
        // フォームに既存データを設定
        this.scheduleText.value = schedule.text || '';
        this.startTime.value = schedule.startTime || '';
        this.endTime.value = schedule.endTime || '';
        this.eventColor.value = schedule.color || '#4a90e2';
        this.repeatType.value = schedule.repeat || 'none';
        this.startDate.value = schedule.startDate || '';
        this.endDate.value = schedule.endDate || '';
        this.enableNotification.checked = schedule.notification || false;
        this.notificationTime.value = schedule.notificationTime || '0';
        
        // 期間指定の表示制御
        if (schedule.repeat === 'period') {
            this.periodGroup.style.display = 'block';
        }
        
        this.editingScheduleIndex = index;
    }
    
    deleteIndividualSchedule(scheduleKey, index) {
        if (!confirm('この予定を削除しますか？')) return;
        
        const schedules = this.schedules[scheduleKey];
        let targetSchedule;
        
        if (Array.isArray(schedules)) {
            targetSchedule = schedules[index];
            schedules.splice(index, 1);
            if (schedules.length === 0) {
                delete this.schedules[scheduleKey];
            } else if (schedules.length === 1) {
                this.schedules[scheduleKey] = schedules[0];
            }
        } else {
            targetSchedule = schedules;
            delete this.schedules[scheduleKey];
        }
        
        // 期間指定予定の場合、期間全体を削除
        if (targetSchedule && targetSchedule.repeat === 'period') {
            this.deletePeriodEvents(targetSchedule);
        }
        
        this.saveSchedules();
        this.render();
        this.displayExistingSchedules(scheduleKey);
    }
    
    deletePeriodEvents(scheduleData) {
        if (!scheduleData.startDate || !scheduleData.endDate) return;
        
        const startDate = new Date(scheduleData.startDate);
        const endDate = new Date(scheduleData.endDate);
        const currentDate = new Date(startDate);
        
        // 期間内の全ての日から該当予定を削除
        while (currentDate <= endDate) {
            const dateKey = this.getDateKey(currentDate);
            
            // 全メンバーをチェック
            for (let member = 1; member <= 5; member++) {
                const key = `${dateKey}-${member}`;
                const existingSchedules = this.schedules[key];
                
                if (existingSchedules) {
                    if (Array.isArray(existingSchedules)) {
                        // 配列から該当期間予定を削除
                        const filtered = existingSchedules.filter(s => 
                            !(s.repeat === 'period' && 
                              s.startDate === scheduleData.startDate && 
                              s.endDate === scheduleData.endDate &&
                              s.text === scheduleData.text)
                        );
                        
                        if (filtered.length === 0) {
                            delete this.schedules[key];
                        } else if (filtered.length === 1) {
                            this.schedules[key] = filtered[0];
                        } else {
                            this.schedules[key] = filtered;
                        }
                    } else {
                        // 単一予定の場合
                        if (existingSchedules.repeat === 'period' && 
                            existingSchedules.startDate === scheduleData.startDate && 
                            existingSchedules.endDate === scheduleData.endDate &&
                            existingSchedules.text === scheduleData.text) {
                            delete this.schedules[key];
                        }
                    }
                }
            }
            
            currentDate.setDate(currentDate.getDate() + 1);
        }
    }
    
    setupViewControls() {
        this.monthViewBtn.addEventListener('click', () => this.setViewMode('month'));
        this.weekViewBtn.addEventListener('click', () => this.setViewMode('week'));
        this.yearViewBtn.addEventListener('click', () => this.setViewMode('year'));
    }
    
    setupToolbar() {
        this.exportBtn.addEventListener('click', () => this.exportData());
        this.importBtn.addEventListener('click', () => this.importFile.click());
        this.importFile.addEventListener('change', (e) => this.importData(e));
        this.holidayBtn.addEventListener('click', () => this.toggleHolidays());
        this.notificationBtn.addEventListener('click', () => this.showNotificationSettings());
        this.alignColumnsBtn.addEventListener('click', () => this.alignColumns());
    }
    
    initFirebase() {
        const firebaseConfig = {
            apiKey: "AIzaSyDemo-AIzaSyDMCEX5JpwMzlz9Yv2Ci_PoCbzVIiyhuco-With-Your-Key",
            authDomain: "family-calender-ea0f1.firebaseapp.com",
            databaseURL: "https://family-calender-ea0f1-default-rtdb.firebaseio.com",
            projectId: "family-calender-ea0f1"
        };
        
        try {
            firebase.initializeApp(firebaseConfig);
            this.database = firebase.database();
        } catch (error) {
            console.log('ローカルモードで動作します');
        }
    }
    
    setupFirebaseConnection() {
        this.connectBtn.addEventListener('click', () => this.connectToFamily());
        
        // 保存されたファミリーIDを読み込み
        const savedFamilyId = localStorage.getItem('familyId');
        if (savedFamilyId) {
            this.familyIdInput.value = savedFamilyId;
            this.connectToFamily();
        }
    }
    
    connectToFamily() {
        const familyId = this.familyIdInput.value.trim();
        if (!familyId || !this.database) {
            alert('ファミリーIDを入力してください');
            return;
        }
        
        this.familyId = familyId;
        localStorage.setItem('familyId', familyId);
        
        // Firebaseからデータを読み込み
        this.loadFromFirebase();
        
        // リアルタイム同期を設定
        this.setupRealtimeSync();
        
        this.isConnected = true;
        this.updateConnectionStatus();
    }
    
    loadFromFirebase() {
        if (!this.database || !this.familyId) return;
        
        this.database.ref(`families/${this.familyId}`).once('value')
            .then((snapshot) => {
                const data = snapshot.val();
                if (data) {
                    this.schedules = data.schedules || {};
                    if (data.familyNames) {
                        data.familyNames.forEach((name, i) => {
                            const input = document.getElementById(`member${i+1}`);
                            if (input) input.value = name || '';
                        });
                    }
                    if (data.columnWidths) {
                        this.columnWidths = data.columnWidths;
                        this.updateGridColumns();
                    }
                    this.updateMemberHeaders();
                    this.render();
                }
            })
            .catch((error) => {
                console.error('Firebase読み込みエラー:', error);
            });
    }
    
    saveToFirebase() {
        if (!this.database || !this.familyId) {
            this.saveSchedules(); // ローカルに保存
            return;
        }
        
        const familyNames = Array.from({length: 5}, (_, i) => 
            document.getElementById(`member${i+1}`).value
        );
        
        const data = {
            schedules: this.schedules,
            familyNames: familyNames,
            columnWidths: this.columnWidths,
            lastUpdated: Date.now()
        };
        
        this.database.ref(`families/${this.familyId}`).set(data)
            .catch((error) => {
                console.error('Firebase保存エラー:', error);
                this.saveSchedules(); // フォールバック
            });
    }
    
    setupRealtimeSync() {
        if (!this.database || !this.familyId) return;
        
        this.database.ref(`families/${this.familyId}`).on('value', (snapshot) => {
            const data = snapshot.val();
            if (data && data.lastUpdated !== this.lastUpdated) {
                this.schedules = data.schedules || {};
                
                // 家族名の更新時はイベントリスナーを一時的に無効化
                if (data.familyNames) {
                    this.isUpdatingFromFirebase = true;
                    data.familyNames.forEach((name, i) => {
                        const input = document.getElementById(`member${i+1}`);
                        if (input && input.value !== name) {
                            input.value = name || '';
                        }
                    });
                    this.updateMemberHeaders();
                    setTimeout(() => {
                        this.isUpdatingFromFirebase = false;
                    }, 100);
                }
                
                // 列幅の同期
                if (data.columnWidths) {
                    this.columnWidths = data.columnWidths;
                    this.updateGridColumns();
                }
                
                this.render();
                this.lastUpdated = data.lastUpdated;
            }
        });
    }
    
    updateConnectionStatus() {
        if (this.isConnected) {
            this.connectionStatus.textContent = `接続中: ${this.familyId}`;
            this.connectionStatus.className = 'connected';
        } else {
            this.connectionStatus.textContent = '未接続';
            this.connectionStatus.className = 'disconnected';
        }
    }
    
    setupColumnResize() {
        const headers = document.querySelector('.grid-headers');
        this.resizers = [];
        
        this.columnWidths.forEach((width, index) => {
            const resizer = document.createElement('div');
            resizer.className = 'column-resizer';
            resizer.addEventListener('mousedown', (e) => this.startResize(e, index));
            headers.appendChild(resizer);
            this.resizers.push(resizer);
        });
        
        this.updateResizerPositions();
    }
    
    updateResizerPositions() {
        if (!this.resizers) return;
        
        this.resizers.forEach((resizer, index) => {
            const leftPosition = this.columnWidths.slice(0, index + 1).reduce((a, b) => a + b, 0);
            resizer.style.left = `${leftPosition}px`;
        });
    }
    
    startResize(e, columnIndex) {
        const startX = e.clientX;
        const startWidth = this.columnWidths[columnIndex];
        
        const onMouseMove = (e) => {
            const diff = e.clientX - startX;
            this.columnWidths[columnIndex] = Math.max(50, startWidth + diff);
            this.updateGridColumns();
        };
        
        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            this.saveColumnWidths();
        };
        
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }
    
    updateGridColumns() {
        const columns = this.columnWidths.map(w => `${w}px`).join(' ');
        document.documentElement.style.setProperty('--grid-columns', columns);
        this.updateResizerPositions();
    }
    
    setViewMode(mode) {
        this.viewMode = mode;
        document.querySelectorAll('.view-controls button').forEach(btn => btn.classList.remove('active'));
        document.getElementById(`${mode}View`).classList.add('active');
        this.render();
    }
    
    navigate(direction) {
        if (this.viewMode === 'month') {
            this.currentDate.setMonth(this.currentDate.getMonth() + direction);
        } else if (this.viewMode === 'week') {
            this.currentDate.setDate(this.currentDate.getDate() + (direction * 7));
        } else if (this.viewMode === 'year') {
            this.currentDate.setFullYear(this.currentDate.getFullYear() + direction);
        }
        this.render();
    }
    
    exportData() {
        const data = {
            schedules: this.schedules,
            columnWidths: this.columnWidths,
            familyNames: Array.from({length: 5}, (_, i) => 
                document.getElementById(`member${i+1}`).value
            )
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'calendar-data.json';
        a.click();
        URL.revokeObjectURL(url);
    }
    
    importData(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                this.schedules = data.schedules || {};
                this.columnWidths = data.columnWidths || this.columnWidths;
                if (data.familyNames) {
                    data.familyNames.forEach((name, i) => {
                        document.getElementById(`member${i+1}`).value = name;
                    });
                }
                this.updateGridColumns();
                this.updateMemberHeaders();
                this.render();
                this.saveSchedules();
                alert('データをインポートしました');
            } catch (error) {
                alert('ファイルの読み込みに失敗しました');
            }
        };
        reader.readAsText(file);
    }
    
    toggleHolidays() {
        this.showHolidays = !this.showHolidays;
        this.holidayBtn.textContent = this.showHolidays ? '祝日非表示' : '祝日表示';
        this.render();
    }
    
    loadHolidays() {
        this.holidays = {
            // 2024年（現在の年も含める）
            '2024-0-1': '元日',
            '2024-0-8': '成人の日',
            '2024-1-11': '建国記念の日',
            '2024-1-12': '建国記念の日 振替休日',
            '2024-1-23': '天皇誕生日',
            '2024-2-20': '春分の日',
            '2024-3-29': '昭和の日',
            '2024-4-3': '憲法記念日',
            '2024-4-4': 'みどりの日',
            '2024-4-5': 'こどもの日',
            '2024-6-15': '海の日',
            '2024-7-11': '山の日',
            '2024-8-16': '敬老の日',
            '2024-8-22': '秋分の日',
            '2024-8-23': '秋分の日 振替休日',
            '2024-9-14': 'スポーツの日',
            '2024-10-3': '文化の日',
            '2024-10-23': '勤労感謝の日',
            
            // 2025年
            '2025-0-1': '元日',
            '2025-0-13': '成人の日',
            '2025-1-11': '建国記念の日',
            '2025-1-23': '天皇誕生日',
            '2025-1-24': '天皇誕生日 振替休日',
            '2025-2-20': '春分の日',
            '2025-3-29': '昭和の日',
            '2025-4-3': '憲法記念日',
            '2025-4-4': 'みどりの日',
            '2025-4-5': 'こどもの日',
            '2025-6-21': '海の日',
            '2025-7-11': '山の日',
            '2025-8-15': '敬老の日',
            '2025-8-23': '秋分の日',
            '2025-9-13': 'スポーツの日',
            '2025-10-3': '文化の日',
            '2025-10-23': '勤労感謝の日',
            '2025-10-24': '勤労感謝の日 振替休日',
            
            // 2026年
            '2026-0-1': '元日',
            '2026-0-12': '成人の日',
            '2026-1-11': '建国記念の日',
            '2026-1-23': '天皇誕生日',
            '2026-2-20': '春分の日',
            '2026-3-29': '昭和の日',
            '2026-4-3': '憲法記念日',
            '2026-4-4': 'みどりの日',
            '2026-4-5': 'こどもの日',
            '2026-4-6': 'こどもの日 振替休日',
            '2026-6-20': '海の日',
            '2026-7-11': '山の日',
            '2026-8-21': '敬老の日',
            '2026-8-23': '秋分の日',
            '2026-9-12': 'スポーツの日',
            '2026-10-3': '文化の日',
            '2026-10-23': '勤労感謝の日',
            
            // 2027年
            '2027-0-1': '元日',
            '2027-0-11': '成人の日',
            '2027-1-11': '建国記念の日',
            '2027-1-23': '天皇誕生日',
            '2027-2-21': '春分の日',
            '2027-3-29': '昭和の日',
            '2027-4-3': '憲法記念日',
            '2027-4-4': 'みどりの日',
            '2027-4-5': 'こどもの日',
            '2027-6-19': '海の日',
            '2027-7-11': '山の日',
            '2027-7-12': '山の日 振替休日',
            '2027-8-20': '敬老の日',
            '2027-8-23': '秋分の日',
            '2027-9-11': 'スポーツの日',
            '2027-10-3': '文化の日',
            '2027-10-4': '文化の日 振替休日',
            '2027-10-23': '勤労感謝の日',
            
            // 2028年
            '2028-0-1': '元日',
            '2028-0-10': '成人の日',
            '2028-1-11': '建国記念の日',
            '2028-1-23': '天皇誕生日',
            '2028-2-20': '春分の日',
            '2028-3-29': '昭和の日',
            '2028-4-3': '憲法記念日',
            '2028-4-4': 'みどりの日',
            '2028-4-5': 'こどもの日',
            '2028-6-17': '海の日',
            '2028-7-11': '山の日',
            '2028-8-18': '敬老の日',
            '2028-8-22': '秋分の日',
            '2028-9-9': 'スポーツの日',
            '2028-10-3': '文化の日',
            '2028-10-23': '勤労感謝の日',
            
            // 2029年
            '2029-0-1': '元日',
            '2029-0-8': '成人の日',
            '2029-1-11': '建国記念の日',
            '2029-1-12': '建国記念の日 振替休日',
            '2029-1-23': '天皇誕生日',
            '2029-2-20': '春分の日',
            '2029-3-29': '昭和の日',
            '2029-3-30': '昭和の日 振替休日',
            '2029-4-3': '憲法記念日',
            '2029-4-4': 'みどりの日',
            '2029-4-5': 'こどもの日',
            '2029-6-16': '海の日',
            '2029-7-11': '山の日',
            '2029-8-17': '敬老の日',
            '2029-8-23': '秋分の日',
            '2029-9-8': 'スポーツの日',
            '2029-10-3': '文化の日',
            '2029-10-23': '勤労感謝の日',
            
            // 2030年
            '2030-0-1': '元日',
            '2030-0-14': '成人の日',
            '2030-1-11': '建国記念の日',
            '2030-1-23': '天皇誕生日',
            '2030-2-20': '春分の日',
            '2030-3-29': '昭和の日',
            '2030-4-3': '憲法記念日',
            '2030-4-4': 'みどりの日',
            '2030-4-5': 'こどもの日',
            '2030-6-15': '海の日',
            '2030-7-11': '山の日',
            '2030-8-16': '敬老の日',
            '2030-8-23': '秋分の日',
            '2030-9-14': 'スポーツの日',
            '2030-10-3': '文化の日',
            '2030-10-23': '勤労感謝の日'
        };
    }
    
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }
    
    showNotificationSettings() {
        alert('通知設定は予定編集時に設定できます');
    }
    
    startNotificationCheck() {
        setInterval(() => this.checkNotifications(), 60000); // 1分ごとにチェック
    }
    
    checkNotifications() {
        const now = new Date();
        Object.keys(this.schedules).forEach(key => {
            const schedule = this.schedules[key];
            if (schedule && typeof schedule === 'object' && schedule.notification && schedule.startTime) {
                const [dateKey, member] = key.split('-');
                const [year, month, day] = dateKey.split('-').map(Number);
                const [hour, minute] = schedule.startTime.split(':').map(Number);
                const scheduleTime = new Date(year, month, day, hour, minute);
                const notifyTime = new Date(scheduleTime.getTime() - (schedule.notificationTime || 0) * 60000);
                
                if (Math.abs(now.getTime() - notifyTime.getTime()) < 30000) { // 30秒以内
                    this.showNotification(schedule.text, scheduleTime);
                }
            }
        });
    }
    
    showNotification(text, time) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('予定のお知らせ', {
                body: `${time.getHours()}:${time.getMinutes().toString().padStart(2, '0')} - ${text}`,
                icon: '/favicon.ico'
            });
        }
    }
    
    isSameDay(date1, date2) {
        return date1.getDate() === date2.getDate() &&
               date1.getMonth() === date2.getMonth() &&
               date1.getFullYear() === date2.getFullYear();
    }
    
    previousMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.render();
    }
    
    nextMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.render();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new Calendar();
});