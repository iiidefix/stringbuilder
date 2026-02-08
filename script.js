$(function() {
	"use strict";

	window.iiidefix = window.iiidefix || {};
	window.iiidefix.stringbuilder = window.iiidefix.stringbuilder || {};

	var headers = [], formulaE = [];
	var formulaFunctions = {
		f_func:    function()        { return Array.prototype.slice.call(arguments).join('; '); },

		f_abc:     function(n)       { return ((parseInt(n) - 1) % 26 + 10).toString(36); },
		f_casel:   function(s)       { return s.toLowerCase(); },
		f_caseu:   function(s)       { return s.toUpperCase(); },
		f_repeat:  function(v, t)    { return (new Array(parseInt(t) + 1)).join(v); },
		f_replace: function(t, o, n) { return t.split(o).join(n); },
		f_slice:   function(s, b, e) { return s.slice(b, e); },
		f_split:   function(s, t, i) { var a = s.split(t); return a[((i < 0) ? a.length : 0) + parseInt(i)]; },

		f_calc:    function(s)       { return eval("(" + s.replace(/[^0-9+\-*\/%()]/g, '') + ")"); },
		f_ceil:    function(x)       { return Math.ceil(x); },
		f_floor:   function(x)       { return Math.floor(x); },
		f_round:   function(x)       { return Math.round(x); },
		f_pad:     function(a, b)    { a = "" + a; return ("" + Math.pow(10, b) + a).slice(((b > a.length) ? -b : -a.length)); },
	};
	window.iiidefix.stringbuilder.formulaFunctions = formulaFunctions;

	$('table thead').on('focus', 'tr th', function() {
		var t = $(this).text().trim();
		window.setTimeout(function() { $('.headersList').val(t).change(); }, 2);
	}).on('blur', 'tr th', function() {
		var headerE = $('table thead tr th').toArray();
		headers = $.map(headerE, function(e) {
			return $(e).text().trim();
		});

		updateSelects();

		var t = $(this).text().trim();
		window.setTimeout(function() { $('.headersList').val(t).change(); }, 1);
	}).on('click', 'input[type="checkbox"]', function() {
		var $n = $(this).next();
		$n.attr('contenteditable', this.checked?"plaintext-only":"false");
		var i = $('table thead tr.formula td [type="checkbox"]').index(this) + 1;
		$('table tbody tr td:nth-child('+i+')').attr('contenteditable', (!this.checked)?"plaintext-only":"false");
		$n.focus();

		refreshTable();
	});
	$('table tbody').on('focus', 'tr', function() {
		var i = $('table tbody tr').index(this) + 1;
		 $('.rowList').val(i).change();
	}).on('click', 'tr', function() {
		var i = $('table tbody tr').index(this) + 1;
		 $('.rowList').val(i).change();
	}).on('focus', 'tr td', function() {
		var i = $(this).parent().children('td').index(this);
		 $('.headersList').val(headers[i]).change();
	}).on('click', 'tr td', function() {
		var i = $(this).parent().children('td').index(this);
		 $('.headersList').val(headers[i]).change();
	});

	$('body').on('focus', '[contenteditable]', function(e) {
		// window.setTimeout(function() { document.execCommand('selectAll',false,null); }, 1);
		const editableElement = e.originalTarget;
        const range = document.createRange();
        range.selectNodeContents(editableElement);

        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
	}).on('blur', '[contenteditable]', function() {
		var t = $(this).text().trim();
		$(this).text(t);

		refreshTable();
	}).on('focus', '#globalVars > div', function() {
		$('.globalVarList').val($(this).data('name'));
	}).on('click', '.addGlobalVar', function() {
		var x = prompt('variable name');
		if (!x) return;
		$('<div></div>').attr('contenteditable', "plaintext-only").attr('data-name', x).appendTo('#globalVars').focus();

		updateSelects();
		refreshTable();
	}).on('click', '.renGlobalVar', function() {
		var o = $('[data-name="'+$('#globalVarList').val()+'"]').data('name');
		var x = prompt('variable name', o);
		if (!x) return;
		$('[data-name="'+$('#globalVarList').val()+'"]').attr('data-name', x).data('name', x).focus();

		updateSelects();
		refreshTable();
	}).on('click', '.delGlobalVar', function() {
		$('[data-name="'+$('#globalVarList').val()+'"]').remove();

		updateSelects();
		refreshTable();
	}).on('click', '.addColumn', function() {
		var n = headers.indexOf($('#headersList').val()), p = $(this).data('loc');
		$('table thead tr.label th:eq('+n+')')[p](
			$('<th></th>')
			.attr('contenteditable', "plaintext-only")
			.text('new')
		);
		$('table thead tr.formula td:eq('+n+')')[p](
			$('<td></td>')
			.append($('<input />').attr('type', 'checkbox'))
			.append($('<i></i>').attr('contenteditable', "false"))
		);
		$('table tbody tr').each(function() {
			$('td:eq('+n+')', this)[p]($('<td></td>').attr('contenteditable', "plaintext-only"));
		});
		n += (p == 'after') ? 1 : 0;

		updateSelects();
		refreshTable();
		$('table thead tr.label th:eq('+n+')').focus();
	}).on('click', '.delColumn', function() {
		if (headers.length == 1) return;
		var n = headers.indexOf($('#headersList').val());
		$('table thead tr.label th:eq('+n+')').remove();
		$('table thead tr.formula td:eq('+n+')').remove();
		$('table tbody tr').each(function() {
			$('td:eq('+n+')', this).remove();
		});

		updateSelects();
		refreshTable();
		$('table thead tr.label th:first-child').blur();
	}).on('change', '#rowList', function() {
		$('table tbody tr.sel').removeClass('sel');
		$('table tbody tr:eq('+($(this).val()-1)+')').addClass('sel');
	}).on('click', '.addRow', function() {
		var n = $('#rowList').val() - 1, p = $(this).data('loc');
		var $tr = $('<tr></tr>');

		for (var i = 0; i < formulaE.length; i++) {
			var x = $('<td></td>').attr('contenteditable', (!formulaE[i])?"plaintext-only":"false");
			$tr.append(x);
		}

		$('table tbody tr:eq('+n+')')[p]($tr);

		updateSelects();
		refreshTable();
		n += (p == 'after') ? 2 : 1;
		window.setTimeout(function() { $('#rowList').val(n).change(); }, 2);
	}).on('click', '.delRow', function() {
		if ($('table tbody tr').length == 1) return;
		var $tr = $('table tbody tr.sel');
		var i = $('table tbody tr').index($tr) + 1;
		$tr.remove();
		if (i > $('table tbody tr').length) i = $('table tbody tr').length;

		updateSelects();
		refreshTable();
		window.setTimeout(function() { $('.rowList').val(i).change(); }, 1);
	}).on('click', '.toRaw', function(e) {
		var n = headers.indexOf($('#headersList').val()), t = "";
		$('table tbody tr').each(function() {
			t += $('td:eq('+n+')', this).text() + "\n";
		});
		$('#raw').val(t.trim()+((e.shiftKey)?"\n":""));
	}).on('click', '.fromRaw', function() {
		var n = headers.indexOf($('#headersList').val());
		var lines = $('#raw').val().trim().split("\n");

		if (formulaE[n]) $('table thead tr.formula td [type="checkbox"]:eq('+n+')').click();

		var $tr = $('<tr></tr>');
		if (lines.length > $('tbody tr').length) {
			for (var i = 0; i < formulaE.length; i++) {
				var x = $('<td></td>').attr('contenteditable', (!formulaE[i])?"plaintext-only":"false");
				$tr.append(x);
			}
		}
		while (lines.length > $('tbody tr').length) {
			$('table tbody').append($tr.clone());
		}

		window.setTimeout(function() {
			updateSelects();
			$('.rowList').val(lines.lenght).change();
			$('.headersList').val(headers[n]);
		}, 1);

		$('table tbody tr').each(function(i) {
			$('td:eq('+n+')', this).text(lines[i].trim());
		});

		refreshTable();
	}).on('click', '.save', function(e) {
		var o = { g: [], c: [] };
		$.each($('#globalVars [data-name]').toArray(), function() {
			var $this = $(this);
			o.g.push({
				n: $this.data('name'),
				v: $this.text().trim()
			});
		});

		$.each($('table thead tr.label th').toArray(), function(i) {
			var c = $('table thead tr.formula td:eq('+i+') [type="checkbox"]')[0].checked;
			o.c.push({
				n: $(this).text().trim(),
				c: (c) ? 1 : 0,
				f: $('table thead tr.formula td:eq('+i+') i').text().trim(),
				r: (c) ? [] : $.map($('table tbody tr').toArray(), function(e) {
					return $('td:eq('+i+')', e).text().trim();
				})
			});
		});

		$('#raw').val(JSON.stringify(o, undefined, ((e.shiftKey)?2:undefined)));
	}).on('click', '.load', function() {
		var o = { g: [], c: [] }, r = 1;
		try {
			$.extend(o, JSON.parse($('#raw').val()));
		}
		catch (e) {
			alert("not valid");
			return;
		}

		$('#globalVars').empty().append($.map(o.g, function (e) {
			return $('<div></div>').attr('contenteditable', "plaintext-only").attr('data-name', e.n).text(e.v);
		}));

		$('table thead tr.label, table thead tr.formula').empty();
		$.each(o.c, function (i, e) {
			$('table thead tr.label').append(
				$('<th></th>')
				.attr('contenteditable', "plaintext-only")
				.text(e.n)
			);
			var x;
			$('table thead tr.formula').append(
				$('<td></td>')
				.append(x = $('<input />').attr('type', 'checkbox'))
				.append($('<i></i>').attr('contenteditable', "false").text(e.f))
			);
			if (e.c) x.click();
			r = (e.r.length > r) ? e.r.length : r;
		});

		$('table tbody').empty();
		for ( var i = 0; i < r; i++) {
			$('table tbody').append(
				$('<tr></tr>').append(
					$.map(o.c, function (e) {
						return $('<td></td>').attr('contenteditable', (!e.e)?"plaintext-only":"false").text(e.r[i]);
					})
				)
			);
		}

		$('table thead tr.label, table thead th:last-child').blur();

		updateSelects();
		refreshTable();
	}).on('click', '.copy', function() {
		navigator.clipboard.writeText($('#raw').val());
	}).on('click', '.paste', function() {
		navigator.clipboard.readText().then(text => $('#raw').val(text));
	});

	$('table thead tr th:last-child').blur();

	if (location.protocol != "https:") $(".copy, .paste").hide();


	function updateSelects() {
		var gl = $('.globalVarList').html('');
		$.each($('#globalVars [data-name]').toArray(), function() {
			gl.append($('<option></option>').text($(this).data('name')));
		});
		gl.val($('#globalVars [data-name]:last-child').data('name')).change();

		var hl = $('.headersList').html('');
		$.each(headers, function() {
			hl.append($('<option></option>').text(this)).change();
		});
		hl.val(headers[headers.length-1]);

		var rl = $('.rowList').html('');
		$.each($('table tbody tr').toArray(), function(i) {
			rl.append($('<option></option>').text(i + 1));
		});
		rl.val($('table tbody tr').length).change();
	}

	function refreshTable() {
		var formulaC = $('table thead tr.formula td [type="checkbox"]').toArray();
		formulaE = $.map(formulaC, function(e) {
			return e.checked;
		});
		var formulaI = $('table thead tr.formula td i').toArray();
		var formulas = $.map(formulaI, function(e, i) {
			if (!formulaE[i]) return '';
			var sec = "f_";// + Math.random().toString(36).substr(2, 5) + "_";
			var f = function() {};
			var func = "f = function(y, x) { return "+parseFormular($(e).text().trim(), sec)+"; };";
			eval(func);
			return f.bind({}, formulaFunctions);
		});

		//do the magic
		$('table tbody tr').each(function(j, f) {
			var val = [];
			$('td', this).each(function(i, e) {
				var $this = $(this);
				val['!'] = j + 1;
				if (formulaE[i]) $this.text(formulas[i](val).toString().trim());
				val.push($this.text());
			});
		});
	}
	window.iiidefix.stringbuilder.refreshTable = refreshTable;

	function parseFormular(formula, sec) {
		var form = formula + String.fromCharCode(0);
		var t = [], state = 0, value = "", argum = "", argnl = 0;
		var	STATE_EMPTY = 0,
			STATE_STRING = 1, STATE_NUMBER = 2,
			STATE_VARGLO = 3, STATE_VARLOC = 4,
			STATE_FUNNAM = 5, STATE_FUNARG = 6, STATE_FUNSEP = 7;
		for (var i = 0; i < form.length; i++) {
			if (form[i] == ';' && state != STATE_STRING && state != STATE_FUNARG) {//argument seperator
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_EMPTY;
				value = "";
				t.push([STATE_FUNSEP, ";"]);
			}
			else if (form[i] == '"' && state != STATE_STRING && state != STATE_FUNARG) {//string begin
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_STRING;
				value = "";
			}
			else if (form[i] == '"' && form[i-1] != '\\' && state == STATE_STRING) {//string end
				t.push([STATE_STRING, value]);
				state = STATE_EMPTY;
				value = "";
			}
			else if (form[i] == '#' && state != STATE_STRING && state != STATE_FUNARG) {//number
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_NUMBER;
				value = "";
			}
			else if (form[i] == '$' && state != STATE_STRING && state != STATE_FUNARG) {//globalvar
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_VARGLO;
				value = "";
			}
			else if (form[i] == '@' && state != STATE_STRING && state != STATE_FUNARG) {//localvar
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_VARLOC;
				value = "";
			}
			else if (form[i] == '%' && state != STATE_STRING && state != STATE_FUNARG) {//function
				if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_FUNNAM;
				value = "";
				argum = "";
			}
			else if (form[i] == '(' && state == STATE_FUNNAM) {//function arguments
				state = STATE_FUNARG;
				argum = "";
			}
			else if (form[i] == '(' && state == STATE_FUNARG) {//nested function arguments
				argnl++;
				argum += form[i];
			}
			else if (form[i] == ')' && state == STATE_FUNARG && argnl != 0) {//nested function arguments
				argnl--;
				argum += form[i];
			}
			else if (form[i] == ')' && state == STATE_FUNARG) {//function arguments end
				if (state != STATE_EMPTY) t.push([STATE_FUNNAM, value, argum]);
				state = STATE_EMPTY;
				value = "";
				argum = "";
			}
			else if (form[i] == String.fromCharCode(0)) {//end
				if (state == STATE_FUNARG) t.push([STATE_FUNNAM, value, argum]);
				else if (state != STATE_EMPTY) t.push([state, value]);
				state = STATE_EMPTY;
				value = "";
			}
			else if (state == STATE_FUNARG) {//function argument list
				argum += form[i];
			}
			else if (state == STATE_NUMBER) {//number
				if ("0123456789,.-".indexOf(form[i]) !== -1)
					value += form[i];
			}
			else {//everything else
				value += form[i];
			}
		}

		var func = '"';
		for (var i = 0; i < t.length; i++) {
			if (t[i][0] == STATE_STRING) {//string
				func += t[i][1];
			}
			else if (t[i][0] == STATE_NUMBER) {//number
				func += '"+'+t[i][1]+'+"';
			}
			else if (t[i][0] == STATE_VARGLO) {//global var
				func += $('[data-name="'+t[i][1].trim()+'"]').text();
			}
			else if (t[i][0] == STATE_VARLOC) {//local var
				var q = headers.indexOf(t[i][1].trim());
				if (q != -1)
					func += '"+x['+q+']+"';
				if (t[i][1] == '!')
					func += '"+x[\'!\']+"';
			}
			else if (t[i][0] == STATE_FUNNAM) {//function
				func += '"+y.'+sec+t[i][1]+"("+parseFormular(t[i][2], sec)+')+"';
			}
			else if (t[i][0] == STATE_FUNSEP) {//function argument seperator
				func += '","';
			}
		}
		func += '"';
		func = func.replace(/^""\+/, '').replace(',""+', ',').replace('+""', '');//remove ""+ / +""
		return func;
	}
	window.iiidefix.stringbuilder.parseFormular = parseFormular;
});
